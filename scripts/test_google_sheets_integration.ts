import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";

const TEST_DB_PATH = path.join(process.cwd(), "prisma", "test_sheets_isolated.db");
const PROD_DB_PATH = path.join(process.cwd(), "prisma", "dev.db");

function cleanupTestDb() {
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    const p = TEST_DB_PATH + suffix;
    if (fs.existsSync(p)) {
      try {
        fs.unlinkSync(p);
      } catch {
        // Ignore transient Windows file lock if releasing
      }
    }
  }
}

/**
 * Loads google-apps-script/Code.gs inside a sandboxed VM backed by an in-memory SpreadsheetApp mock,
 * exercising real doPost(e), LockService, PropertiesService, ScriptProperties, header creation,
 * Column A Submission ID deduplication, and Plain Text (@) formula-injection protection.
 */
function createSandboxedAppsScriptHarness(scriptProperties: Record<string, string>) {
  const code = fs.readFileSync(
    path.join(process.cwd(), "google-apps-script", "Code.gs"),
    "utf8"
  );

  const sheetData: string[][] = [];
  const numberFormats: string[][] = [];
  let frozenRows = 0;
  let lockCount = 0;
  let releaseCount = 0;

  const mockSheet = {
    getLastRow: () => sheetData.length,
    setFrozenRows: (n: number) => {
      frozenRows = n;
    },
    getRange: (row: number, col: number, numRows: number, numCols: number) => ({
      setNumberFormat: (fmt: string) => {
        for (let r = 0; r < numRows; r++) {
          const ri = row - 1 + r;
          numberFormats[ri] = numberFormats[ri] || [];
          for (let c = 0; c < numCols; c++) {
            numberFormats[ri][col - 1 + c] = fmt;
          }
        }
      },
      setValues: (values: unknown[][]) => {
        for (let r = 0; r < numRows; r++) {
          const ri = row - 1 + r;
          sheetData[ri] = sheetData[ri] || [];
          for (let c = 0; c < numCols; c++) {
            sheetData[ri][col - 1 + c] = String(values[r][c] ?? "");
          }
        }
      },
      setFontWeight: () => {},
      getValues: () => {
        const out: string[][] = [];
        for (let r = 0; r < numRows; r++) {
          const ri = row - 1 + r;
          const srcRow = sheetData[ri] || [];
          const rowOut: string[] = [];
          for (let c = 0; c < numCols; c++) {
            rowOut.push(srcRow[col - 1 + c] ?? "");
          }
          out.push(rowOut);
        }
        return out;
      },
    }),
  };

  const sandbox = {
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => scriptProperties[k] ?? null,
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {
          lockCount++;
        },
        releaseLock: () => {
          releaseCount++;
        },
      }),
    },
    SpreadsheetApp: {
      openById: (id: string) => {
        if (id !== scriptProperties.SPREADSHEET_ID) {
          throw new Error("Spreadsheet not found");
        }
        return {
          getSheets: () => [mockSheet],
          getSheetByName: (name: string) => (name === "Submissions" ? mockSheet : null),
        };
      },
    },
    ContentService: {
      MimeType: { JSON: "JSON" },
      createTextOutput: (text: string) => ({
        _text: text,
        setMimeType() {
          return this;
        },
        getContent() {
          return this._text;
        },
      }),
    },
    Utilities: {
      formatDate: () => "2026-12-02 00:30:00",
    },
    console: { error: () => {}, log: () => {} },
  };

  const ctx = vm.createContext(sandbox);
  vm.runInContext(code, ctx);

  return {
    invokePost: (bodyObj: unknown) => {
      const event = {
        postData: { contents: typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj) },
      };
      const out = (ctx as unknown as { doPost: (e: unknown) => { getContent: () => string } }).doPost(
        event
      );
      return JSON.parse(out.getContent()) as Record<string, unknown>;
    },
    getSheetData: () => sheetData,
    getNumberFormats: () => numberFormats,
    getFrozenRows: () => frozenRows,
    getLockStats: () => ({ lockCount, releaseCount }),
  };
}

async function runTests() {
  console.log("Starting Google Sheets Integration Test Suite...\n");

  let total = 0;
  let passed = 0;
  function assert(cond: boolean, name: string) {
    total++;
    if (cond) {
      passed++;
      console.log(`  PASS: ${name}`);
    } else {
      console.error(`  FAIL: ${name}`);
      throw new Error(`Assertion failed: ${name}`);
    }
  }

  // 1. Test Apps Script Code.gs directly in sandbox
  const expectedSecret = "test-super-secret-token-xyz-123";
  const appsScript = createSandboxedAppsScriptHarness({
    SPREADSHEET_ID: "sheet_id_mock_001",
    WEBHOOK_SECRET: expectedSecret,
  });

  // Invalid secret in Code.gs
  const gsUnauthorized = appsScript.invokePost({
    secret: "wrong-secret",
    submissionId: "NSC-UNIT-1",
    firstName: "Amina",
    lastName: "Saidi",
    phone: "+213550112233",
    email: "amina@test.dz",
    departments: "Peda",
  });
  assert(gsUnauthorized.ok === false && gsUnauthorized.status === "unauthorized", "Code.gs rejects invalid secret");
  assert(!JSON.stringify(gsUnauthorized).includes(expectedSecret), "Code.gs never echoes secret in error response");
  assert(appsScript.getSheetData().length === 0, "Code.gs does not write headers/rows when unauthorized");

  // Missing required fields in Code.gs
  const gsMissing = appsScript.invokePost({
    secret: expectedSecret,
    submissionId: "NSC-UNIT-2",
    firstName: "OnlyFirst",
  });
  assert(gsMissing.ok === false && gsMissing.status === "invalid_payload", "Code.gs validates required fields");

  // 2. Wrap Apps Script harness in a real local HTTP server so Next.js API calls run over HTTP
  let remoteMode: "healthy" | "unavailable_503" | "timeout_hang" = "healthy";
  let lastReceivedBody: Record<string, unknown> | null = null;
  let httpCallCount = 0;

  const server = http.createServer((req, res) => {
    if (req.method !== "POST") {
      res.writeHead(405);
      res.end("Method Not Allowed");
      return;
    }

    httpCallCount++;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      if (remoteMode === "unavailable_503") {
        res.writeHead(503, { "Content-Type": "text/plain" });
        res.end("Service Unavailable");
        return;
      }
      if (remoteMode === "timeout_hang") {
        // Hold open intentionally longer than test timeout
        setTimeout(() => {
          if (!res.writableEnded) {
            res.writeHead(504);
            res.end("Gateway Timeout");
          }
        }, 2500);
        return;
      }

      const raw = Buffer.concat(chunks).toString("utf8");
      try {
        lastReceivedBody = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        lastReceivedBody = null;
      }
      const gsResult = appsScript.invokePost(raw);
      const statusCode = gsResult.status === "unauthorized" ? 401 : 200;
      res.writeHead(statusCode, { "Content-Type": "application/json" });
      res.end(JSON.stringify(gsResult));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Failed to bind mock HTTP server");
  }
  const mockWebhookUrl = `http://127.0.0.1:${address.port}/exec`;

  cleanupTestDb();
  fs.copyFileSync(PROD_DB_PATH, TEST_DB_PATH);

  process.env.DATABASE_URL = "file:./test_sheets_isolated.db";
  process.env.GOOGLE_SHEETS_WEBHOOK_URL = mockWebhookUrl;
  process.env.GOOGLE_SHEETS_WEBHOOK_SECRET = expectedSecret;

  const testPrisma = new PrismaClient({
    datasources: { db: { url: "file:./test_sheets_isolated.db" } },
  });

  const baselineFailedCount = await testPrisma.application.count({
    where: { sheetSyncStatus: "FAILED" },
  });

  try {
    const { POST } = await import("../app/api/membership/route");
    const { syncApplicationToGoogleSheets, retryFailedGoogleSheetsSyncs } = await import(
      "../lib/integrations/googleSheets"
    );

    const makeReq = (body: unknown) =>
      new NextRequest("http://localhost:3000/api/membership", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.99", // Should NEVER be forwarded to Google Sheets
        },
        body: JSON.stringify(body),
      });

    // Test 1: Valid submission -> DB + Google Sheets row with 8 columns + formula protection + Africa/Algiers
    const res1 = await POST(
      makeReq({
        firstName: "=1+1Malik",
        lastName: "Boudjema",
        phone: "0551 22 33 44",
        email: "Malik.Boudjema@University.DZ",
        departments: ["Peda", "Event", "Relation Intern et Extern"],
      })
    );
    assert(res1.status === 201, "Valid submission returns HTTP 201");
    const json1 = await res1.json();
    assert(json1.success === true, "Response has success: true");
    assert(json1.data.sheetsSync?.status === "SYNCED", "Response marks sheetsSync.status === SYNCED");
    assert(json1.data.sheetsSync?.duplicateSkipped === false, "First sync not marked duplicateSkipped");
    assert(json1.data.sheetsSync?.error === null, "Synced response has error: null");

    const rowsAfter1 = appsScript.getSheetData();
    assert(rowsAfter1.length === 2, "Sheet created header row + 1 data row");
    assert(
      JSON.stringify(rowsAfter1[0]) ===
        JSON.stringify([
          "Submission ID",
          "Submission Date",
          "First Name",
          "Last Name",
          "Phone",
          "Email",
          "Departments",
          "Application Status",
        ]),
      "Header row matches exact 8 required columns"
    );
    assert(appsScript.getFrozenRows() === 1, "Header row is frozen");

    const dataRow1 = rowsAfter1[1];
    assert(dataRow1[0] === json1.data.id, "Column A preserves exact backend Application ID");
    assert(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(dataRow1[1]), "Column B is formatted timestamp");
    assert(dataRow1[2] === "'=1+1Malik", "Formula injection payload is plain-text escaped with single leading quote");
    assert(dataRow1[3] === "Boudjema", "Column D matches Last Name");
    assert(dataRow1[4] === "'+213551223344", "Column E canonical phone stored as plain text");
    assert(dataRow1[5] === "malik.boudjema@university.dz", "Column F normalized email matches");
    assert(
      dataRow1[6] === "Peda, Event, Relation Intern et Extern",
      "Column G includes all selected readable departments separated by commas"
    );
    assert(dataRow1[7] === "PENDING", "Column H records PENDING application status");
    assert(
      appsScript.getNumberFormats()[1].every((fmt) => fmt === "@"),
      "Entire inserted row uses explicit Plain Text (@) cell format"
    );
    assert(
      lastReceivedBody !== null &&
        !("ip" in lastReceivedBody) &&
        !("ipAddress" in lastReceivedBody),
      "Webhook payload does not include IP addresses"
    );

    const dbRow1 = await testPrisma.application.findUnique({
      where: { applicationId: json1.data.id },
      include: { departmentChoices: true },
    });
    assert(dbRow1?.sheetSyncStatus === "SYNCED", "DB tracks SYNCED status");
    assert(dbRow1?.departmentChoices.length === 3, "All 3 departments linked in DB");

    // Test 2: Duplicate submission rejected at API layer -> zero extra DB row or Sheet call
    const callsBeforeDup = httpCallCount;
    const resDup = await POST(
      makeReq({
        firstName: "Malik",
        lastName: "Duplicate",
        phone: "0559 00 11 22",
        email: "malik.boudjema@university.dz",
        departments: ["Peda"],
      })
    );
    assert(resDup.status === 409, "Duplicate email blocked with 409 Conflict");
    assert(httpCallCount === callsBeforeDup, "Duplicate API request never invokes Google Sheets");

    // Test 3: Calling syncApplicationToGoogleSheets again skips already SYNCED record
    const resResync = await syncApplicationToGoogleSheets(json1.data.id, {
      prismaClient: testPrisma,
    });
    assert(resResync.status === "SYNCED" && resResync.duplicateSkipped === true, "Idempotent sync skips already SYNCED row");
    assert(httpCallCount === callsBeforeDup, "Idempotent sync skips network call");

    // Test 4: Invalid form data -> 400 Bad Request, zero Sheets call
    const resBad = await POST(
      makeReq({
        firstName: "A",
        lastName: "Valid",
        phone: "abc0550123456",
        email: "bad-email",
        departments: ["Invalid"],
      })
    );
    assert(resBad.status === 400, "Invalid form submission rejected with HTTP 400");
    assert(httpCallCount === callsBeforeDup, "Invalid submission never invokes Google Sheets");

    // Test 5: Invalid webhook secret -> DB preserved, HTTP 201 returned, FAILED status, zero leaked secrets/URLs
    process.env.GOOGLE_SHEETS_WEBHOOK_SECRET = "wrong-server-secret";
    const resBadSecret = await POST(
      makeReq({
        firstName: "Nadia",
        lastName: "Mansouri",
        phone: "0661 44 55 66",
        email: "nadia.mansouri@university.dz",
        departments: ["Design"],
      })
    );
    assert(resBadSecret.status === 201, "Invalid secret does NOT cause applicant submission to fail (HTTP 201 preserved)");
    const jsonBadSecret = await resBadSecret.json();
    const jsonBadSecretStr = JSON.stringify(jsonBadSecret);
    assert(jsonBadSecret.data.sheetsSync?.status === "FAILED", "Invalid secret yields explicit FAILED sync status");
    assert(!jsonBadSecretStr.includes(mockWebhookUrl), "Webhook URL never returned in API response");
    assert(!jsonBadSecretStr.includes("wrong-server-secret"), "Webhook secret never returned in API response");

    const dbBadSecret = await testPrisma.application.findUnique({
      where: { applicationId: jsonBadSecret.data.id },
    });
    assert(!!dbBadSecret && dbBadSecret.sheetSyncStatus === "FAILED", "DB preserves Nadia application with FAILED sync status");
    assert(
      !!dbBadSecret?.sheetSyncError && !dbBadSecret.sheetSyncError.includes(mockWebhookUrl),
      "Stored DB sync error is sanitized without URLs or secrets"
    );

    // Test 6: Google Sheets unavailable (503) -> DB preserved, bounded retry runs cleanly, FAILED recorded
    process.env.GOOGLE_SHEETS_WEBHOOK_SECRET = expectedSecret;
    remoteMode = "unavailable_503";
    const resDown = await POST(
      makeReq({
        firstName: "Yacine",
        lastName: "Khelifi",
        phone: "0770 88 99 00",
        email: "yacine.khelifi@university.dz",
        departments: ["Montage", "Sport"],
      })
    );
    assert(resDown.status === 201, "Sheets 503 unavailability preserves DB save (HTTP 201)");
    const jsonDown = await resDown.json();
    assert(jsonDown.data.sheetsSync?.status === "FAILED", "Sheets 503 yields explicit FAILED status");
    const dbDown = await testPrisma.application.findUnique({
      where: { applicationId: jsonDown.data.id },
    });
    assert(dbDown?.sheetSyncStatus === "FAILED", "DB tracks FAILED status on outage");
    assert((dbDown?.sheetSyncAttempts ?? 0) === 2, "Transient 503 performs 1 bounded automatic retry (2 total attempts)");

    // Test 7: Safe recovery retry when Sheets comes back online -> syncs Nadia & Yacine without duplicates
    remoteMode = "healthy";
    const retrySummary1 = await retryFailedGoogleSheetsSyncs({
      prismaClient: testPrisma,
    });
    assert(
      retrySummary1.totalChecked === baselineFailedCount + 2,
      "Retry batch picks up both newly FAILED applications"
    );
    assert(
      retrySummary1.synced === baselineFailedCount + 2 && retrySummary1.failed === 0,
      "All FAILED applications recover on retry"
    );
    assert(
      appsScript.getSheetData().length === 4 + baselineFailedCount,
      "Sheet now has Header + baseline failed retries + Malik + Nadia + Yacine"
    );

    // Test 8: Forced retry when DB flag resets but row already exists remotely -> Column A prevents duplicate row!
    await testPrisma.application.update({
      where: { applicationId: jsonDown.data.id },
      data: { sheetSyncStatus: "FAILED" },
    });
    const retrySummary2 = await retryFailedGoogleSheetsSyncs({
      prismaClient: testPrisma,
    });
    assert(
      retrySummary2.synced === 1 && retrySummary2.duplicateSkipped === 1,
      "Remote duplicate Detection returns duplicate and counts duplicateSkipped cleanly"
    );
    assert(
      appsScript.getSheetData().length === 4 + baselineFailedCount,
      "Retry did NOT insert a duplicate row in Google Sheets"
    );

    // Test 9: Unconfigured env returns explicit PENDING (never claims SYNCED)
    delete process.env.GOOGLE_SHEETS_WEBHOOK_URL;
    delete process.env.GOOGLE_SHEETS_WEBHOOK_SECRET;
    const resUnconf = await POST(
      makeReq({
        firstName: "Lina",
        lastName: "Ziani",
        phone: "0552 33 44 55",
        email: "lina.ziani@university.dz",
        departments: ["Peda"],
      })
    );
    assert(resUnconf.status === 201, "Unconfigured Sheets still saves DB record cleanly (HTTP 201)");
    const jsonUnconf = await resUnconf.json();
    assert(jsonUnconf.data.sheetsSync?.status === "PENDING", "Unconfigured Sheets explicitly returns PENDING (never SYNCED)");

    assert(appsScript.getLockStats().lockCount === appsScript.getLockStats().releaseCount, "Apps Script LockService always paired acquire/release");

    console.log(`\nAll ${passed}/${total} Google Sheets integration tests passed!`);
  } finally {
    await testPrisma.$disconnect();
    server.close();
    await new Promise((r) => setTimeout(r, 250));
    cleanupTestDb();
  }
}

runTests().catch((err) => {
  console.error("Google Sheets integration test failed:", err);
  process.exit(1);
});
