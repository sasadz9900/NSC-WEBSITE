import type { PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/prisma";

export type SheetSyncStatus = "PENDING" | "SYNCED" | "FAILED";

export interface GoogleSheetsSyncSummary {
  status: SheetSyncStatus;
  syncedAt: string | null;
  duplicateSkipped: boolean;
  error: string | null;
}

export interface GoogleSheetsConfig {
  webhookUrl: string;
  webhookSecret: string;
}

export interface GoogleSheetsSubmissionPayload {
  submissionId: string;
  submissionDate: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  departments: string;
  applicationStatus: string;
}

export interface SyncApplicationOptions {
  prismaClient?: PrismaClient;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxAttempts?: number;
  retryDelayMs?: number;
  configOverride?: Partial<GoogleSheetsConfig>;
}

const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_MAX_ATTEMPTS = 2;
const DEFAULT_RETRY_DELAY_MS = 450;

/**
 * Formats a Date into deterministic Africa/Algiers local wall-clock time (`YYYY-MM-DD HH:mm:ss`).
 */
export function formatAlgiersTimestamp(date: Date): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Algiers",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      parts[part.type] = part.value;
    }
  }

  const hour = parts.hour === "24" ? "00" : (parts.hour ?? "00");
  return `${parts.year}-${parts.month}-${parts.day} ${hour}:${parts.minute ?? "00"}:${parts.second ?? "00"}`;
}

/**
 * Strips control characters and normalizes whitespace before sending text externally.
 */
export function sanitizePlainTextField(value: unknown, maxLength = 500): string {
  if (value === null || value === undefined) return "";
  const raw = typeof value === "string" ? value : String(value);
  const cleaned = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\x00-\x1F\x7F]/g, "")
    .trim();

  if (cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength);
  }
  return cleaned;
}

/**
 * Prevents spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) by prefixing a
 * single apostrophe once so Google Sheets stores values strictly as literal plain text.
 */
export function escapeSpreadsheetFormulaText(value: unknown, maxLength = 500): string {
  const cleaned = sanitizePlainTextField(value, maxLength);
  if (!cleaned) return "";
  if (cleaned.startsWith("'")) return cleaned;
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

/**
 * Reads and validates server-side Google Sheets configuration from environment variables.
 * Never exposed to client components or API error messages.
 */
export function getGoogleSheetsConfig(
  override?: Partial<GoogleSheetsConfig>
): { config: GoogleSheetsConfig | null; error: string | null } {
  const webhookUrl = (override?.webhookUrl ?? process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? "").trim();
  const webhookSecret = (override?.webhookSecret ?? process.env.GOOGLE_SHEETS_WEBHOOK_SECRET ?? "").trim();

  if (!webhookUrl || !webhookSecret) {
    return {
      config: null,
      error: "Google Sheets sync is not configured.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(webhookUrl);
  } catch {
    return {
      config: null,
      error: "Google Sheets webhook configuration is invalid.",
    };
  }

  const isLocalHttp =
    process.env.NODE_ENV !== "production" &&
    parsed.protocol === "http:" &&
    (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost");

  if (parsed.protocol !== "https:" && !isLocalHttp) {
    return {
      config: null,
      error: "Google Sheets webhook endpoint must use HTTPS.",
    };
  }

  return {
    config: { webhookUrl: parsed.toString(), webhookSecret },
    error: null,
  };
}

/**
 * Builds the 8-column sanitized payload matching Columns A..H without unnecessary PII or IPs.
 */
export function buildGoogleSheetsSubmissionPayload(input: {
  applicationId: string;
  submittedAt: Date;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  departments: string[];
  status: string;
}): GoogleSheetsSubmissionPayload {
  return {
    submissionId: sanitizePlainTextField(input.applicationId, 80),
    submissionDate: formatAlgiersTimestamp(input.submittedAt),
    firstName: escapeSpreadsheetFormulaText(input.firstName, 120),
    lastName: escapeSpreadsheetFormulaText(input.lastName, 120),
    phone: escapeSpreadsheetFormulaText(input.phone, 40),
    email: escapeSpreadsheetFormulaText(input.email, 200),
    departments: escapeSpreadsheetFormulaText(input.departments.join(", "), 300),
    applicationStatus: escapeSpreadsheetFormulaText(input.status || "PENDING", 40),
  };
}

interface WebhookAttemptResult {
  ok: boolean;
  duplicateSkipped: boolean;
  transient: boolean;
  error: string | null;
}

async function postOnce(
  payload: GoogleSheetsSubmissionPayload,
  config: GoogleSheetsConfig,
  fetchFn: typeof fetch,
  timeoutMs: number
): Promise<WebhookAttemptResult> {
  try {
    const response = await fetchFn(config.webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        secret: config.webhookSecret,
        ...payload,
      }),
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      const jsonVal = JSON.parse(rawText);
      if (jsonVal && typeof jsonVal === "object" && !Array.isArray(jsonVal)) {
        parsed = jsonVal as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }

    if (response.status === 401 || response.status === 403 || parsed?.status === "unauthorized") {
      return {
        ok: false,
        duplicateSkipped: false,
        transient: false,
        error: "Google Sheets webhook authentication failed.",
      };
    }

    if (!response.ok) {
      const isTransientHttp = response.status === 429 || response.status >= 500;
      return {
        ok: false,
        duplicateSkipped: false,
        transient: isTransientHttp,
        error: isTransientHttp
          ? "Google Sheets webhook is temporarily unavailable."
          : "Google Sheets webhook rejected the submission.",
      };
    }

    if (!parsed) {
      return {
        ok: false,
        duplicateSkipped: false,
        transient: false,
        error: "Google Sheets webhook returned an invalid non-JSON response.",
      };
    }

    if (parsed.ok !== true) {
      const status = typeof parsed.status === "string" ? parsed.status : "";
      const transient = status === "error";
      return {
        ok: false,
        duplicateSkipped: false,
        transient,
        error:
          status === "misconfigured"
            ? "Google Sheets Apps Script configuration or worksheet tab is invalid."
            : status === "invalid_payload"
              ? "Google Sheets webhook rejected malformed application data."
              : "Google Sheets synchronization failed on remote endpoint.",
      };
    }

    const remoteStatus = parsed.status;
    if (remoteStatus !== "added" && remoteStatus !== "duplicate") {
      return {
        ok: false,
        duplicateSkipped: false,
        transient: false,
        error: "Google Sheets webhook returned an unrecognized confirmation status.",
      };
    }

    const echoedId = typeof parsed.submissionId === "string" ? parsed.submissionId.trim() : "";
    if (echoedId && echoedId !== payload.submissionId) {
      return {
        ok: false,
        duplicateSkipped: false,
        transient: false,
        error: "Google Sheets webhook returned a mismatched submission ID.",
      };
    }

    return {
      ok: true,
      duplicateSkipped: remoteStatus === "duplicate",
      transient: false,
      error: null,
    };
  } catch (err: unknown) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      duplicateSkipped: false,
      transient: true,
      error: isTimeout
        ? "Google Sheets webhook request timed out."
        : "Google Sheets webhook is temporarily unreachable.",
    };
  }
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sends a stored Application to the configured Google Apps Script Web App with bounded retry
 * and idempotent database sync-state tracking. Never deletes or rejects the saved DB record.
 */
export async function syncApplicationToGoogleSheets(
  applicationId: string,
  options: SyncApplicationOptions = {}
): Promise<GoogleSheetsSyncSummary> {
  const db = options.prismaClient ?? defaultPrisma;
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxAttempts = Math.max(1, options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);

  const application = await db.application.findUnique({
    where: { applicationId },
    include: {
      departmentChoices: {
        include: { department: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!application) {
    return {
      status: "FAILED",
      syncedAt: null,
      duplicateSkipped: false,
      error: "Application record could not be found for synchronization.",
    };
  }

  // Prevent duplicate synchronization once recorded as synced
  if (application.sheetSyncStatus === "SYNCED") {
    return {
      status: "SYNCED",
      syncedAt: application.sheetSyncedAt ? application.sheetSyncedAt.toISOString() : null,
      duplicateSkipped: true,
      error: null,
    };
  }

  const { config, error: configError } = getGoogleSheetsConfig(options.configOverride);
  if (!config) {
    const sanitizedConfigError = configError || "Google Sheets sync is not configured.";
    await db.application.update({
      where: { applicationId },
      data: {
        sheetSyncStatus: "PENDING",
        sheetSyncError: sanitizedConfigError,
      },
    });
    return {
      status: "PENDING",
      syncedAt: null,
      duplicateSkipped: false,
      error: sanitizedConfigError,
    };
  }

  const resolvedDepartments =
    application.departmentChoices.length > 0
      ? application.departmentChoices.map((choice) => choice.department.name)
      : (application.departmentsFormatted || "")
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean);

  const payload = buildGoogleSheetsSubmissionPayload({
    applicationId: application.applicationId,
    submittedAt: application.submittedAt,
    firstName: application.firstName,
    lastName: application.lastName,
    phone: application.phone,
    email: application.email,
    departments: resolvedDepartments,
    status: application.status,
  });

  let attemptsUsed = 0;
  let lastResult: WebhookAttemptResult = {
    ok: false,
    duplicateSkipped: false,
    transient: false,
    error: "Google Sheets synchronization failed.",
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    attemptsUsed = attempt;
    lastResult = await postOnce(payload, config, fetchFn, timeoutMs);
    if (lastResult.ok || !lastResult.transient || attempt === maxAttempts) {
      break;
    }
    if (retryDelayMs > 0) {
      await waitMs(retryDelayMs * attempt);
    }
  }

  if (lastResult.ok) {
    const syncedAt = new Date();
    await db.application.update({
      where: { applicationId },
      data: {
        sheetSyncStatus: "SYNCED",
        sheetSyncedAt: syncedAt,
        sheetSyncError: null,
        sheetSyncAttempts: { increment: attemptsUsed },
      },
    });

    return {
      status: "SYNCED",
      syncedAt: syncedAt.toISOString(),
      duplicateSkipped: lastResult.duplicateSkipped,
      error: null,
    };
  }

  const sanitizedError = sanitizePlainTextField(
    lastResult.error || "Google Sheets synchronization failed.",
    240
  );

  await db.application.update({
    where: { applicationId },
    data: {
      sheetSyncStatus: "FAILED",
      sheetSyncedAt: null,
      sheetSyncError: sanitizedError,
      sheetSyncAttempts: { increment: attemptsUsed },
    },
  });

  return {
    status: "FAILED",
    syncedAt: null,
    duplicateSkipped: false,
    error: sanitizedError,
  };
}

export interface RetrySyncBatchOptions extends SyncApplicationOptions {
  includePending?: boolean;
  limit?: number;
  maxTotalAttempts?: number;
}

export interface RetrySyncBatchSummary {
  totalChecked: number;
  synced: number;
  duplicateSkipped: number;
  failed: number;
  pending: number;
  results: Array<{
    applicationId: string;
    status: SheetSyncStatus;
    duplicateSkipped: boolean;
    error: string | null;
  }>;
}

/**
 * Safely retries Google Sheets synchronization for applications in FAILED (or optionally PENDING)
 * status. Sequential execution combined with server + Apps Script Submission ID checks prevents
 * duplicate rows on retry.
 */
export async function retryFailedGoogleSheetsSyncs(
  options: RetrySyncBatchOptions = {}
): Promise<RetrySyncBatchSummary> {
  const db = options.prismaClient ?? defaultPrisma;
  const includePending = options.includePending ?? false;
  const limit = Math.max(1, Math.min(200, options.limit ?? 50));
  const maxTotalAttempts = Math.max(1, options.maxTotalAttempts ?? 10);

  const statuses: SheetSyncStatus[] = includePending ? ["FAILED", "PENDING"] : ["FAILED"];

  const candidates = await db.application.findMany({
    where: {
      sheetSyncStatus: { in: statuses },
      sheetSyncAttempts: { lt: maxTotalAttempts },
    },
    orderBy: { submittedAt: "asc" },
    take: limit,
    select: { applicationId: true },
  });

  const summary: RetrySyncBatchSummary = {
    totalChecked: candidates.length,
    synced: 0,
    duplicateSkipped: 0,
    failed: 0,
    pending: 0,
    results: [],
  };

  for (const row of candidates) {
    const res = await syncApplicationToGoogleSheets(row.applicationId, options);
    summary.results.push({
      applicationId: row.applicationId,
      status: res.status,
      duplicateSkipped: res.duplicateSkipped,
      error: res.error,
    });
    if (res.status === "SYNCED") {
      summary.synced++;
      if (res.duplicateSkipped) summary.duplicateSkipped++;
    } else if (res.status === "PENDING") {
      summary.pending++;
    } else {
      summary.failed++;
    }
  }

  return summary;
}
