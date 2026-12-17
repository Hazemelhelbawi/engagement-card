/**
 * Ahmed & Manel engagement guest list.
 *
 * Bind this script to the organizer's private spreadsheet
 * (Extensions → Apps Script). Deploy it as a web app that runs as the
 * owner. The spreadsheet is never shared. Callers must send SHARED_SECRET.
 *
 * Run `setup` once from the editor after adding the script property.
 */

var RSVP_SHEET = "RSVP Submissions";
var ACCOUNT_SHEET = "Instagram Accounts";
var LEDGER_SHEET = "_ledger";
var HEADCOUNT_SHEET = "Headcount";
var RSVP_TOTAL_COLUMN = "I";
var RSVP_PLUS_COLUMN = "H";
var TIMEZONE = "Africa/Cairo";

var RSVP_HEADERS = [
  "ID",
  "Primary Name",
  "Primary Instagram",
  "Primary Instagram Link",
  "Additional Guest Name",
  "Additional Guest Instagram",
  "Additional Guest Instagram Link",
  "Has Plus One",
  "Total Guests",
  "Submission Date",
];
var RSVP_HEADERS_LEGACY = [
  "ID",
  "Primary Instagram",
  "Additional Guest Instagram",
  "Has Plus One",
  "Total Attendees",
  "Submission Date",
];
var ACCOUNT_HEADERS = [
  "Instagram Username",
  "Full Name",
  "Profile URL",
  "Account Type",
  "Associated Primary Account",
  "Submission ID",
];
var ACCOUNT_HEADERS_LEGACY = [
  "Instagram Username",
  "Account Type",
  "Associated Primary Account",
  "Submission ID",
];
var LEDGER_HEADERS = [
  "Idempotency Key",
  "Submission ID",
  "Status",
  "Primary Instagram",
  "Updated At",
];

var RSVP_ID = 0;
var RSVP_PRIMARY_NAME = 1;
var RSVP_PRIMARY = 2;
var RSVP_PRIMARY_LINK = 3;
var RSVP_GUEST_NAME = 4;
var RSVP_GUEST = 5;
var RSVP_GUEST_LINK = 6;
var RSVP_PLUS = 7;
var RSVP_TOTAL = 8;
var RSVP_DATE = 9;

var ACCOUNT_USER = 0;
var ACCOUNT_NAME = 1;
var ACCOUNT_URL = 2;
var ACCOUNT_TYPE = 3;
var ACCOUNT_PRIMARY = 4;
var ACCOUNT_SUBMISSION = 5;

var LEDGER_KEY = 0;
var LEDGER_SUBMISSION = 1;
var LEDGER_STATUS = 2;
var LEDGER_UPDATED = 4;

function doGet() {
  return ContentService.createTextOutput("Engagement guest list.").setMimeType(
    ContentService.MimeType.TEXT,
  );
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return json_({ ok: false, error: "invalid_body" });
    if (e.postData.contents.length > 6000) return json_({ ok: false, error: "invalid_body" });

    var body = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
    if (!secret) return json_({ ok: false, error: "not_configured" });
    if (!secretsMatch_(body && body.secret, secret)) return json_({ ok: false, error: "unauthorized" });

    var result = dispatch_(body);
    result.ok = true;
    return json_(result);
  } catch (err) {
    var code = err && err.code ? String(err.code) : "server_error";
    if (code === "server_error") console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: code });
  }
}

function dispatch_(body) {
  var action = String((body && body.action) || "");
  if (action === "submit") return submit_(body);
  if (action === "list") return listAll_();
  if (action === "delete") return remove_(body);
  fail_("invalid_body");
}

function setup() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActive();
  if (!ss) {
    var boundId = props.getProperty("SPREADSHEET_ID");
    if (boundId) {
      ss = SpreadsheetApp.openById(boundId);
    }
  }
  if (!ss) {
    throw new Error(
      "Open the organizer spreadsheet (Extensions → Apps Script) and run setup, " +
        "or set the script property SPREADSHEET_ID to the spreadsheet ID first.",
    );
  }
  var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
  if (!secret) {
    throw new Error("Add the script property SHARED_SECRET, then run setup again.");
  }
  ss.setSpreadsheetTimeZone(TIMEZONE);
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", ss.getId());
  ensureAll_(ss);
  ensureHeadcountSheet_(ss);
  removeDefaultSheet_(ss);
  Logger.log("Engagement guest list is ready.");
}

/** Run from the editor to rebuild Headcount formulas (no full setup). */
function refreshHeadcount() {
  var ss = getSpreadsheet_();
  repairRsvpTotals_(ss.getSheetByName(RSVP_SHEET));
  refreshHeadcountFormulas_(ss);
  Logger.log("Headcount formulas updated.");
}

function removeDefaultSheet_(spreadsheet) {
  var sheet = spreadsheet.getSheetByName("Sheet1");
  if (!sheet || sheet.getLastRow() > 0 || spreadsheet.getSheets().length < 2) return;
  spreadsheet.deleteSheet(sheet);
}

function submit_(body) {
  return withLock_(function () {
    enforceQuota_("submit", 40);
    var sheets = ensureAll_();
    var snapshots = takeSnapshots_(sheets);
    var mutated = false;
    try {
      return writeSubmission_(body, sheets, function () {
        mutated = true;
      });
    } catch (err) {
      if (mutated) restoreSnapshots_(sheets, snapshots);
      throw err;
    }
  });
}

function listAll_() {
  return withLock_(function () {
    enforceQuota_("list", 120);
    var sheets = ensureAll_();
    return {
      rsvps: readRsvps_(sheets.rsvp),
      accounts: readAccounts_(sheets.accounts),
    };
  });
}

function remove_(body) {
  return withLock_(function () {
    enforceQuota_("delete", 40);
    var id = String((body && body.id) || "");
    if (!/^RSVP-[A-Z0-9]{10}$/.test(id)) fail_("invalid_body");

    var sheets = ensureAll_();
    var snapshots = takeSnapshots_(sheets);
    var mutated = false;
    try {
      if (!findRsvp_(sheets.rsvp, id)) fail_("not_found");
      mutated = true;
      deleteBySubmission_(sheets, id);
      return { deletedId: id };
    } catch (err) {
      if (mutated) restoreSnapshots_(sheets, snapshots);
      throw err;
    }
  });
}

function writeSubmission_(body, sheets, markMutated) {
  var key = String((body && body.idempotencyKey) || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    fail_("invalid_body");
  }

  var existing = readLedger_(sheets.ledger)[key];
  if (existing && existing.status === "committed") {
    var current = findRsvp_(sheets.rsvp, existing.submissionId);
    if (current) return { submission: current };
  }
  if (existing) {
    markMutated();
    deleteBySubmission_(sheets, existing.submissionId);
  }

  var parsed = validateSubmission_(body);
  assertUnique_(sheets, parsed.primary, parsed.guest);

  var id = existing && existing.submissionId ? existing.submissionId : makeId_();
  var stamp = nowStamp_();
  markMutated();
  appendRow_(sheets.ledger, [key, id, "pending", parsed.primary, stamp]);
  appendRow_(sheets.rsvp, [
    id,
    parsed.primaryName,
    "@" + parsed.primary,
    instagramUrl_(parsed.primary),
    parsed.guestName || "",
    parsed.guest ? "@" + parsed.guest : "",
    parsed.guest ? instagramUrl_(parsed.guest) : "",
    parsed.hasPlusOne ? "Yes" : "No",
    parsed.total,
    stamp,
  ]);
  appendRow_(sheets.accounts, [
    "@" + parsed.primary,
    parsed.primaryName,
    instagramUrl_(parsed.primary),
    "Primary",
    "",
    id,
  ]);
  if (parsed.hasPlusOne && parsed.guest) {
    appendRow_(sheets.accounts, [
      "@" + parsed.guest,
      parsed.guestName || "",
      instagramUrl_(parsed.guest),
      "Additional Guest",
      "@" + parsed.primary,
      id,
    ]);
  }
  updateLedgerStatus_(sheets.ledger, key, "committed", stamp);

  return {
    submission: {
      id: id,
      primaryName: parsed.primaryName,
      primaryInstagram: parsed.primary,
      primaryInstagramUrl: instagramUrl_(parsed.primary),
      guestName: parsed.guestName,
      guestInstagram: parsed.guest,
      guestInstagramUrl: parsed.guest ? instagramUrl_(parsed.guest) : null,
      hasPlusOne: parsed.hasPlusOne,
      totalAttendees: parsed.total,
      submittedAt: stamp,
    },
  };
}

function validateSubmission_(body) {
  if (!body || typeof body.hasPlusOne !== "boolean") fail_("invalid_body");
  var primaryName = normalizeName_(body.primaryName);
  if (!primaryName) fail_("invalid_name");
  var primary = normalizeInstagram_(body.primaryInstagram);
  if (!primary) fail_("invalid_instagram");

  if (!body.hasPlusOne) {
    return {
      primaryName: primaryName,
      primary: primary,
      guestName: null,
      guest: null,
      hasPlusOne: false,
      total: 1,
    };
  }

  var guestName = null;
  if (body.guestName != null && String(body.guestName).trim() !== "") {
    guestName = normalizeName_(body.guestName);
    if (!guestName) fail_("invalid_name");
  }
  var guest = null;
  if (body.guestInstagram != null && String(body.guestInstagram).trim() !== "") {
    guest = normalizeInstagram_(body.guestInstagram);
    if (!guest) fail_("invalid_instagram");
    if (guest === primary) fail_("guest_same_as_primary");
  }
  return {
    primaryName: primaryName,
    primary: primary,
    guestName: guestName,
    guest: guest,
    hasPlusOne: true,
    total: 2,
  };
}

function assertUnique_(sheets, primary, guest) {
  var taken = {};
  readRsvps_(sheets.rsvp).forEach(function (row) {
    taken[row.primaryInstagram] = true;
    if (row.guestInstagram) taken[row.guestInstagram] = true;
  });
  readAccounts_(sheets.accounts).forEach(function (row) {
    taken[row.username] = true;
  });
  if (taken[primary]) fail_("duplicate_primary");
  if (guest && taken[guest]) fail_("duplicate_guest");
}

function readRsvps_(sheet) {
  return readBody_(sheet).map(function (row) {
    var id = clean_(row[RSVP_ID]);
    if (!id) return null;
    var primary = normalizeInstagram_(row[RSVP_PRIMARY]);
    if (!primary) return null;
    var primaryName = clean_(row[RSVP_PRIMARY_NAME]);
    var guest = clean_(row[RSVP_GUEST]) ? normalizeInstagram_(row[RSVP_GUEST]) : null;
    var guestName = clean_(row[RSVP_GUEST_NAME]) || null;
    var hasPlusOne = clean_(row[RSVP_PLUS]).toLowerCase() === "yes";
    var total = Number(row[RSVP_TOTAL]);
    if (total !== 1 && total !== 2) total = hasPlusOne ? 2 : 1;
    var primaryLink = clean_(row[RSVP_PRIMARY_LINK]) || instagramUrl_(primary);
    var guestLink = guest ? clean_(row[RSVP_GUEST_LINK]) || instagramUrl_(guest) : null;
    return {
      id: id,
      primaryName: primaryName,
      primaryInstagram: primary,
      primaryInstagramUrl: primaryLink,
      guestName: hasPlusOne ? guestName : null,
      guestInstagram: hasPlusOne ? guest : null,
      guestInstagramUrl: hasPlusOne ? guestLink : null,
      hasPlusOne: hasPlusOne,
      totalAttendees: total,
      submittedAt: stringifyDate_(row[RSVP_DATE]),
    };
  }).filter(Boolean);
}

function readAccounts_(sheet) {
  return readBody_(sheet).map(function (row) {
    var username = normalizeInstagram_(row[ACCOUNT_USER]);
    var submissionId = clean_(row[ACCOUNT_SUBMISSION]);
    var accountType = clean_(row[ACCOUNT_TYPE]);
    if (!username || !submissionId || !accountType) return null;
    var associated = clean_(row[ACCOUNT_PRIMARY]);
    var fullName = clean_(row[ACCOUNT_NAME]);
    var profileUrl = clean_(row[ACCOUNT_URL]) || instagramUrl_(username);
    return {
      username: username,
      fullName: fullName,
      profileUrl: profileUrl,
      accountType: accountType,
      associatedPrimary: associated ? normalizeInstagram_(associated) : null,
      submissionId: submissionId,
    };
  }).filter(Boolean);
}

function findRsvp_(sheet, id) {
  var rows = readRsvps_(sheet);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].id === id) return rows[i];
  }
  return null;
}

function readLedger_(sheet) {
  var map = {};
  readBody_(sheet).forEach(function (row) {
    var key = clean_(row[LEDGER_KEY]);
    if (!key) return;
    map[key] = {
      submissionId: clean_(row[LEDGER_SUBMISSION]),
      status: clean_(row[LEDGER_STATUS]),
    };
  });
  return map;
}

function updateLedgerStatus_(sheet, key, status, stamp) {
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (clean_(values[i][LEDGER_KEY]) === key) {
      sheet.getRange(i + 1, LEDGER_STATUS + 1, 1, 1).setNumberFormat("@").setValue(status);
      sheet.getRange(i + 1, LEDGER_UPDATED + 1, 1, 1).setNumberFormat("@").setValue(stamp);
      return;
    }
  }
  fail_("server_error");
}

function deleteBySubmission_(sheets, submissionId) {
  deleteMatching_(sheets.accounts, ACCOUNT_SUBMISSION, submissionId);
  deleteMatching_(sheets.rsvp, RSVP_ID, submissionId);
  deleteMatching_(sheets.ledger, LEDGER_SUBMISSION, submissionId);
}

function deleteMatching_(sheet, column, expected) {
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--) {
    if (clean_(values[i][column]) === expected) sheet.deleteRow(i + 1);
  }
}

function ensureAll_(ss) {
  var spreadsheet = ss || getSpreadsheet_();
  var sheets = {
    spreadsheet: spreadsheet,
    rsvp: ensureSheet_(spreadsheet, RSVP_SHEET, RSVP_HEADERS),
    accounts: ensureSheet_(spreadsheet, ACCOUNT_SHEET, ACCOUNT_HEADERS),
    ledger: ensureSheet_(spreadsheet, LEDGER_SHEET, LEDGER_HEADERS, true),
  };
  repairRsvpTotals_(sheets.rsvp);
  applyRsvpNumberFormats_(sheets.rsvp);
  refreshHeadcountFormulas_(spreadsheet);
  return sheets;
}

function ensureSheet_(spreadsheet, name, headers, hidden) {
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#3f4c38").setFontColor("#f6f1e7");
    sheet.getRange(1, 1, sheet.getMaxRows(), headers.length).setNumberFormat("@");
    if (hidden) {
      try {
        sheet.hideSheet();
      } catch (ignore) {}
    }
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }

  var width = Math.max(sheet.getLastColumn(), headers.length);
  var first = sheet.getRange(1, 1, 1, width).getValues()[0];
  if (name === RSVP_SHEET) {
    first = normalizeRsvpHeaderRow_(sheet, first);
  }
  if (headersMatch_(first, headers)) return sheet;

  if (name === RSVP_SHEET && headersMatch_(first, RSVP_HEADERS_LEGACY)) {
    migrateRsvpSheet_(sheet);
    return sheet;
  }
  if (name === ACCOUNT_SHEET && headersMatch_(first, ACCOUNT_HEADERS_LEGACY)) {
    migrateAccountSheet_(sheet);
    return sheet;
  }
  fail_("sheet_headers_invalid");
}

function headersMatch_(row, headers) {
  for (var c = 0; c < headers.length; c++) {
    if (clean_(row[c]) !== headers[c]) return false;
  }
  return true;
}

function normalizeRsvpHeaderRow_(sheet, first) {
  var label = clean_(first[RSVP_TOTAL]);
  if (label === "Total Attendees") {
    sheet.getRange(1, RSVP_TOTAL + 1).setValue("Total Guests");
    first[RSVP_TOTAL] = "Total Guests";
  }
  return first;
}

function headerColumnLetter_(headers, names, fallback) {
  for (var i = 0; i < headers.length; i++) {
    var label = clean_(headers[i]);
    for (var j = 0; j < names.length; j++) {
      if (label === names[j]) return columnToLetter_(i + 1);
    }
  }
  return fallback;
}

function columnToLetter_(column) {
  var letter = "";
  while (column > 0) {
    var mod = (column - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    column = Math.floor((column - mod) / 26);
  }
  return letter;
}

function applyRsvpNumberFormats_(sheet) {
  if (!sheet) return;
  sheet.getRange(2, RSVP_TOTAL + 1, sheet.getMaxRows(), 1).setNumberFormat("0");
}

function repairRsvpTotals_(sheet) {
  if (!sheet) return;
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return;
  var headers = values[0];
  var totalIdx = -1;
  var plusIdx = -1;
  for (var c = 0; c < headers.length; c++) {
    var label = clean_(headers[c]);
    if (label === "Total Guests" || label === "Total Attendees") totalIdx = c;
    if (label === "Has Plus One") plusIdx = c;
  }
  if (totalIdx < 0) return;

  var changed = false;
  for (var r = 1; r < values.length; r++) {
    if (!clean_(values[r][RSVP_ID])) continue;

    if (realignMisalignedRsvpRow_(values, headers, r, totalIdx, plusIdx)) {
      changed = true;
      continue;
    }

    var rawTotal = values[r][totalIdx];
    var total = Number(rawTotal);
    var plus = plusIdx >= 0 && clean_(values[r][plusIdx]).toLowerCase() === "yes";
    if (!plus && plusIdx >= 0 && !clean_(values[r][plusIdx])) {
      var legacyPlus = clean_(values[r][3]).toLowerCase();
      if (legacyPlus === "yes" || legacyPlus === "no") plus = legacyPlus === "yes";
    }
    if (!isFinite(total) || total < 1) {
      var legacyTotal = Number(values[r][4]);
      if (isFinite(legacyTotal) && (legacyTotal === 1 || legacyTotal === 2)) {
        total = legacyTotal;
        values[r][totalIdx] = total;
        changed = true;
      } else {
        values[r][totalIdx] = plus ? 2 : 1;
        changed = true;
      }
    } else if (plus && total === 1) {
      values[r][totalIdx] = 2;
      changed = true;
    } else if (!plus && total !== 1 && total !== 2) {
      values[r][totalIdx] = 1;
      changed = true;
    }
  }

  if (changed) {
    sheet.getRange(1, 1, values.length, values[0].length).setValues(values);
    applyRsvpNumberFormats_(sheet);
  }
}

function realignMisalignedRsvpRow_(values, headers, rowIndex, totalIdx, plusIdx) {
  if (headers.length < RSVP_HEADERS.length) return false;
  var row = values[rowIndex];
  if (clean_(row[totalIdx])) return false;

  var maybePlus = clean_(row[3]).toLowerCase();
  var maybeTotal = Number(row[4]);
  var primary = normalizeInstagram_(row[1]);
  if (!primary) return false;
  if (maybePlus !== "yes" && maybePlus !== "no") return false;
  if (!(maybeTotal === 1 || maybeTotal === 2)) return false;

  var guest = clean_(row[2]) ? normalizeInstagram_(row[2]) : null;
  var hasPlus = maybePlus === "yes";
  row[RSVP_PRIMARY_NAME] = clean_(row[RSVP_PRIMARY_NAME]) || "";
  row[RSVP_PRIMARY] = "@" + primary;
  row[RSVP_PRIMARY_LINK] = instagramUrl_(primary);
  row[RSVP_GUEST_NAME] = hasPlus && guest ? "" : "";
  row[RSVP_GUEST] = hasPlus && guest ? "@" + guest : "";
  row[RSVP_GUEST_LINK] = hasPlus && guest ? instagramUrl_(guest) : "";
  row[RSVP_PLUS] = hasPlus ? "Yes" : "No";
  row[RSVP_TOTAL] = hasPlus ? maybeTotal : maybeTotal === 2 ? 2 : 1;
  if (!clean_(row[RSVP_DATE]) && row[5]) row[RSVP_DATE] = row[5];
  values[rowIndex] = row;
  return true;
}

function headcountFormulaValues_(spreadsheet) {
  var rsvp = RSVP_SHEET;
  var rsvpSheet = spreadsheet.getSheetByName(RSVP_SHEET);
  var width = Math.max(rsvpSheet ? rsvpSheet.getLastColumn() : 0, RSVP_HEADERS.length);
  var headers = rsvpSheet ? rsvpSheet.getRange(1, 1, 1, width).getValues()[0] : [];
  var totalCol = headerColumnLetter_(headers, ["Total Guests", "Total Attendees"], RSVP_TOTAL_COLUMN);
  var plusCol = headerColumnLetter_(headers, ["Has Plus One"], RSVP_PLUS_COLUMN);
  var totalRange = "'" + rsvp + "'!" + totalCol + "2:" + totalCol;
  var plusRange = "'" + rsvp + "'!" + plusCol + "2:" + plusCol;
  return [
    ["Metric", "Value"],
    [
      "Total guests (people)",
      "=SUMIF(" +
        totalRange +
        ",1)+SUMIF(" +
        totalRange +
        ",2)+SUMIF(" +
        totalRange +
        ",\"1\")+SUMIF(" +
        totalRange +
        ",\"2\")",
    ],
    ["RSVP replies", "=COUNTA('" + rsvp + "'!A2:A)"],
    ["Replies with a plus-one", "=COUNTIF(" + plusRange + ",\"Yes\")"],
  ];
}

function refreshHeadcountFormulas_(spreadsheet) {
  var sheet = spreadsheet.getSheetByName(HEADCOUNT_SHEET);
  if (!sheet) return;
  sheet.getRange(1, 1, 4, 2).setValues(headcountFormulaValues_(spreadsheet));
  sheet.getRange(2, 2, 4, 1).setNumberFormat("0");
}

function ensureHeadcountSheet_(spreadsheet) {
  var sheet = spreadsheet.getSheetByName(HEADCOUNT_SHEET);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(HEADCOUNT_SHEET);
  }
  sheet.clear();
  sheet.getRange(1, 1, 4, 2).setValues(headcountFormulaValues_(spreadsheet));
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 2).setFontWeight("bold").setBackground("#3f4c38").setFontColor("#f6f1e7");
  sheet.getRange(2, 2, 4, 1).setNumberFormat("0");
  sheet.setColumnWidth(1, 260);
  sheet.setColumnWidth(2, 120);
  try {
    spreadsheet.setActiveSheet(sheet);
    spreadsheet.moveActiveSheet(1);
  } catch (ignore) {}
}

function migrateRsvpSheet_(sheet) {
  var values = sheet.getDataRange().getValues();
  var newRows = [RSVP_HEADERS];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var primary = normalizeInstagram_(row[1]);
    var guestRaw = clean_(row[2]);
    var guest = guestRaw ? normalizeInstagram_(row[2]) : null;
    newRows.push([
      clean_(row[0]),
      "",
      primary ? "@" + primary : clean_(row[1]),
      primary ? instagramUrl_(primary) : "",
      "",
      guest ? "@" + guest : guestRaw,
      guest ? instagramUrl_(guest) : "",
      clean_(row[3]),
      clean_(row[4]),
      row[5],
    ]);
  }
  sheet.clear();
  sheet.getRange(1, 1, newRows.length, RSVP_HEADERS.length).setValues(newRows);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, RSVP_HEADERS.length).setFontWeight("bold").setBackground("#3f4c38").setFontColor("#f6f1e7");
  sheet.getRange(1, 1, sheet.getMaxRows(), RSVP_HEADERS.length).setNumberFormat("@");
}

function migrateAccountSheet_(sheet) {
  var values = sheet.getDataRange().getValues();
  var newRows = [ACCOUNT_HEADERS];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var username = normalizeInstagram_(row[0]);
    newRows.push([
      username ? "@" + username : clean_(row[0]),
      "",
      username ? instagramUrl_(username) : "",
      clean_(row[1]),
      clean_(row[2]),
      clean_(row[3]),
    ]);
  }
  sheet.clear();
  sheet.getRange(1, 1, newRows.length, ACCOUNT_HEADERS.length).setValues(newRows);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, ACCOUNT_HEADERS.length).setFontWeight("bold").setBackground("#3f4c38").setFontColor("#f6f1e7");
  sheet.getRange(1, 1, sheet.getMaxRows(), ACCOUNT_HEADERS.length).setNumberFormat("@");
}

function instagramUrl_(username) {
  return "https://www.instagram.com/" + username + "/";
}

function normalizeName_(input) {
  if (input == null) return null;
  var trimmed = String(input).trim().replace(/\s+/g, " ");
  if (trimmed.length < 2 || trimmed.length > 80) return null;
  if (/[\x00-\x1f]/.test(trimmed)) return null;
  return trimmed;
}

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  var active = null;
  try {
    active = SpreadsheetApp.getActive();
  } catch (ignore) {
    active = null;
  }
  if (!active) fail_("not_configured");
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", active.getId());
  return active;
}

function takeSnapshots_(sheets) {
  return {
    rsvp: sheets.rsvp.getDataRange().getValues(),
    accounts: sheets.accounts.getDataRange().getValues(),
    ledger: sheets.ledger.getDataRange().getValues(),
  };
}

function restoreSnapshots_(sheets, snapshots) {
  restoreSheet_(sheets.rsvp, snapshots.rsvp);
  restoreSheet_(sheets.accounts, snapshots.accounts);
  restoreSheet_(sheets.ledger, snapshots.ledger);
}

function restoreSheet_(sheet, values) {
  sheet.clearContents();
  if (!values || !values.length || !values[0] || !values[0].length) return;
  sheet.getRange(1, 1, values.length, values[0].length).setNumberFormat("@").setValues(normalizeMatrix_(values));
}

function normalizeMatrix_(values) {
  return values.map(function (row) {
    return row.map(function (value) {
      if (value instanceof Date) return Utilities.formatDate(value, TIMEZONE, "yyyy-MM-dd HH:mm");
      return value == null ? "" : String(value);
    });
  });
}

function appendRow_(sheet, values) {
  var row = sheet.getLastRow() + 1;
  sheet.getRange(row, 1, 1, values.length).setNumberFormat("@").setValues([values]);
}

function readBody_(sheet) {
  var values = sheet.getDataRange().getValues();
  return values.slice(1).filter(function (row) {
    return row.some(function (value) {
      return clean_(value) !== "";
    });
  });
}

function normalizeInstagram_(input) {
  var raw = clean_(input);
  if (!raw) return null;
  var trimmed = raw.toLowerCase();
  var username = null;
  var blocked = {
    p: true,
    reel: true,
    reels: true,
    stories: true,
    explore: true,
    tv: true,
    accounts: true,
    direct: true,
    about: true,
  };

  if (trimmed.indexOf("instagram.com") !== -1) {
    var match = trimmed.match(/(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([a-z0-9._]{1,30})\/?/i);
    if (!match) return null;
    username = String(match[1]).toLowerCase();
    if (blocked[username]) return null;
  } else {
    if (/\s/.test(trimmed)) return null;
    username = trimmed.replace(/^@+/, "");
  }

  if (!/^[a-z0-9._]{1,30}$/.test(username)) return null;
  if (username.charAt(0) === "." || username.charAt(username.length - 1) === ".") return null;
  if (username.indexOf("..") !== -1) return null;
  return username;
}

function stringifyDate_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, TIMEZONE, "yyyy-MM-dd HH:mm");
  return clean_(value);
}

function clean_(value) {
  return String(value == null ? "" : value).trim();
}

function nowStamp_() {
  return Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd HH:mm");
}

function makeId_() {
  return "RSVP-" + Utilities.getUuid().replace(/-/g, "").substring(0, 10).toUpperCase();
}

function enforceQuota_(action, limit) {
  var cache = CacheService.getScriptCache();
  var minute = Number(Utilities.formatDate(new Date(), TIMEZONE, "m"));
  var bucket = Utilities.formatDate(new Date(), TIMEZONE, "yyyyMMddHH") + Math.floor(minute / 10);
  var key = action + ":" + bucket;
  var current = Number(cache.get(key) || "0");
  if (current >= limit) fail_("rate_limited");
  cache.put(key, String(current + 1), 600);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_("busy");
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function secretsMatch_(provided, expected) {
  if (!provided || !expected) return false;
  var left = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(provided), Utilities.Charset.UTF_8);
  var right = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(expected), Utilities.Charset.UTF_8);
  if (left.length !== right.length) return false;
  var diff = 0;
  for (var i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

function json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function fail_(code) {
  var error = new Error(code);
  error.code = code;
  throw error;
}
