/**
 * NSC Membership — Google Apps Script Web App Webhook
 *
 * Receives verified membership submissions from the Next.js backend (/api/membership)
 * and appends them safely as plain text rows into the configured Google Spreadsheet.
 *
 * Required Script Properties (Project Settings -> Script Properties):
 *   - SPREADSHEET_ID : The target Google Spreadsheet ID (from its URL)
 *   - WEBHOOK_SECRET : Shared server-to-Apps-Script secret matching GOOGLE_SHEETS_WEBHOOK_SECRET
 *
 * Optional Script Property:
 *   - SHEET_NAME     : Target worksheet tab name (defaults to the first sheet)
 */

var HEADERS = [
  "Submission ID",
  "Submission Date",
  "First Name",
  "Last Name",
  "Phone",
  "Email",
  "Departments",
  "Application Status",
];

/**
 * Optional read-only health response (never exposes secrets or spreadsheet contents).
 */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: "NSC Be a Member Google Sheets Webhook",
    method: "POST required",
  });
}

/**
 * Handles POST requests from the Next.js /api/membership backend route.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  var lockAcquired = false;

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({
        ok: false,
        status: "invalid_payload",
        error: "Missing request body.",
      });
    }

    var payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (_parseErr) {
      return jsonResponse_({
        ok: false,
        status: "invalid_payload",
        error: "Malformed JSON payload.",
      });
    }

    if (!payload || typeof payload !== "object") {
      return jsonResponse_({
        ok: false,
        status: "invalid_payload",
        error: "Payload must be a JSON object.",
      });
    }

    // 1. Validate Script Properties configuration
    var props = PropertiesService.getScriptProperties();
    var spreadsheetId = String(props.getProperty("SPREADSHEET_ID") || "").trim();
    var expectedSecret = String(props.getProperty("WEBHOOK_SECRET") || "").trim();
    var configuredSheetName = String(props.getProperty("SHEET_NAME") || "").trim();

    if (!spreadsheetId || !expectedSecret) {
      return jsonResponse_({
        ok: false,
        status: "misconfigured",
        error: "Spreadsheet ID or webhook secret is not configured in Script Properties.",
      });
    }

    // 2. Authenticate request using shared secret (never expose expected/provided secret)
    var providedSecret = typeof payload.secret === "string" ? payload.secret.trim() : "";
    if (!providedSecret || !constantTimeEquals_(providedSecret, expectedSecret)) {
      return jsonResponse_({
        ok: false,
        status: "unauthorized",
        error: "Unauthorized webhook request.",
      });
    }

    // 3. Validate required fields (never store IP addresses or unrequested metadata)
    var submissionId = normalizeText_(payload.submissionId, 80);
    var firstName = normalizeText_(payload.firstName, 120);
    var lastName = normalizeText_(payload.lastName, 120);
    var phone = normalizeText_(payload.phone, 40);
    var email = normalizeText_(payload.email, 200);
    var departments = Array.isArray(payload.departments)
      ? normalizeText_(payload.departments.join(", "), 300)
      : normalizeText_(payload.departments, 300);
    var applicationStatus = normalizeText_(payload.applicationStatus || "PENDING", 40) || "PENDING";

    var submissionDate = normalizeText_(payload.submissionDate, 60);
    if (!submissionDate) {
      submissionDate = Utilities.formatDate(new Date(), "Africa/Algiers", "yyyy-MM-dd HH:mm:ss");
    }

    if (!submissionId || !firstName || !lastName || !phone || !email || !departments) {
      return jsonResponse_({
        ok: false,
        status: "invalid_payload",
        error: "Missing required membership application fields.",
      });
    }

    // 4. Acquire script lock to prevent concurrent duplicate writes & header races
    lock.waitLock(15000);
    lockAcquired = true;

    // 5. Open configured spreadsheet and worksheet
    var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    var sheet = configuredSheetName
      ? spreadsheet.getSheetByName(configuredSheetName)
      : spreadsheet.getSheets()[0];

    if (!sheet) {
      return jsonResponse_({
        ok: false,
        status: "misconfigured",
        error: "Configured worksheet could not be opened.",
      });
    }

    // 6. Create headers automatically if sheet is empty
    ensureHeaders_(sheet);

    // 7. Deduplicate by Column A (Submission ID)
    var existingRow = findSubmissionRow_(sheet, submissionId);
    if (existingRow > 0) {
      return jsonResponse_({
        ok: true,
        status: "duplicate",
        submissionId: stripLeadingQuote_(submissionId),
        rowNumber: existingRow,
        message: "Application already recorded.",
      });
    }

    // 8. Format and append row strictly as Plain Text (formula-injection safe)
    var rowValues = [
      toPlainTextCell_(submissionId),
      toPlainTextCell_(submissionDate),
      toPlainTextCell_(firstName),
      toPlainTextCell_(lastName),
      toPlainTextCell_(phone),
      toPlainTextCell_(email),
      toPlainTextCell_(departments),
      toPlainTextCell_(applicationStatus),
    ];

    var targetRow = sheet.getLastRow() + 1;
    var rowRange = sheet.getRange(targetRow, 1, 1, HEADERS.length);
    rowRange.setNumberFormat("@");
    rowRange.setValues([rowValues]);

    return jsonResponse_({
      ok: true,
      status: "added",
      submissionId: stripLeadingQuote_(submissionId),
      rowNumber: targetRow,
      message: "Row added.",
    });
  } catch (error) {
    // Log internal detail safely in Apps Script execution logs only; return generic error
    console.error("NSC Webhook Error:", error && error.message ? error.message : String(error));
    return jsonResponse_({
      ok: false,
      status: "error",
      error: "Failed to synchronize application row.",
    });
  } finally {
    if (lockAcquired) {
      try {
        lock.releaseLock();
      } catch (_releaseErr) {
        // Ignore lock release failure if expired
      }
    }
  }
}

/**
 * Ensures Row 1 contains the expected 8 column headers if the sheet is empty.
 */
function ensureHeaders_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setNumberFormat("@");
    headerRange.setValues([HEADERS]);
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
    return;
  }

  var firstRowValues = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  var isFirstRowEmpty = firstRowValues.every(function (cell) {
    return String(cell || "").trim() === "";
  });

  if (isFirstRowEmpty) {
    var targetHeaderRange = sheet.getRange(1, 1, 1, HEADERS.length);
    targetHeaderRange.setNumberFormat("@");
    targetHeaderRange.setValues([HEADERS]);
    targetHeaderRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
}

/**
 * Checks Column A (rows 2..lastRow) for an existing Submission ID.
 * Returns 1-based row number if found, or 0 otherwise.
 */
function findSubmissionRow_(sheet, submissionId) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return 0;
  }

  var targetId = stripLeadingQuote_(submissionId).trim();
  var columnA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();

  for (var i = 0; i < columnA.length; i++) {
    var cellId = stripLeadingQuote_(String(columnA[i][0] || "")).trim();
    if (cellId && cellId === targetId) {
      return i + 2;
    }
  }

  return 0;
}

/**
 * Strips control characters, normalizes whitespace, and enforces max field length.
 */
function normalizeText_(value, maxLength) {
  if (value === null || value === undefined) {
    return "";
  }
  var cleaned = String(value)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\x00-\x1F\x7F]/g, "")
    .trim();

  if (maxLength && cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength);
  }
  return cleaned;
}

/**
 * Neutralizes spreadsheet formula injection triggers (=, +, -, @, tab, CR) as plain text.
 * Preserves single leading quote if the backend already neutralized the string.
 */
function toPlainTextCell_(text) {
  if (!text) {
    return "";
  }
  if (text.charAt(0) === "'") {
    return text;
  }
  if (/^[=+\-@\t\r]/.test(text)) {
    return "'" + text;
  }
  return text;
}

function stripLeadingQuote_(value) {
  var s = String(value || "");
  return s.charAt(0) === "'" ? s.slice(1) : s;
}

/**
 * Constant-time string equality check to reduce timing leaks on shared secrets.
 */
function constantTimeEquals_(a, b) {
  var lenA = a.length;
  var lenB = b.length;
  var maxLen = Math.max(lenA, lenB);
  var diff = lenA ^ lenB;

  for (var i = 0; i < maxLen; i++) {
    var codeA = i < lenA ? a.charCodeAt(i) : 0;
    var codeB = i < lenB ? b.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }

  return diff === 0;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
