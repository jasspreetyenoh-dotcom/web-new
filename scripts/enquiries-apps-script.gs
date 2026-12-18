/**
 * YENOH website enquiries: Google Apps Script web app bound to the enquiries Google Sheet.
 * The secret lives only in Script properties (SECRET) and in Vercel (ENQUIRY_SHEET_SECRET), never in this file.
 *
 *   doPost  { secret, action: "add", inquiry, sendEmail }   append a row and email NOTIFY_TO
 *   doPost  { secret, action: "update", id, status }        change a row's status (admin page)
 *   doPost  { secret, action: "delete", id }                remove a row (admin page)
 *   doGet   ?secret=...                                     list all enquiries, newest first
 *
 * Setup steps are in YENOH-CONTACT.md.
 */
const SHEET_NAME = "Enquiries";
const NOTIFY_TO = "grow@yenoh.in";
const HEADERS = ["id", "createdAt", "status", "name", "email", "phone", "company", "projectTypes", "budget", "message", "updatedAt"];
const STATUSES = ["new", "contacted", "in_discussion", "closed"];

function sheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function authorized_(given) {
  const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
  return Boolean(secret) && secret.length >= 24 && typeof given === "string" && given === secret;
}

// Stop spreadsheet formula injection from form text.
function cell_(value) {
  const text = value == null ? "" : String(value);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function rows_(sheet) {
  const values = sheet.getDataRange().getValues();
  return values.slice(1).map(function (row, i) {
    const item = { _row: i + 2 };
    HEADERS.forEach(function (key, c) { item[key] = row[c] instanceof Date ? row[c].toISOString() : String(row[c]); });
    item.projectTypes = item.projectTypes ? item.projectTypes.split(", ") : [];
    return item;
  }).filter(function (r) { return r.id; });
}

function notify_(q) {
  const text = [
    "New enquiry from the YENOH website", "",
    "Name: " + q.name, "Email: " + q.email, "Phone: " + (q.phone || "-"), "Company: " + (q.company || "-"),
    "Project types: " + ((q.projectTypes || []).join(", ") || "-"), "Budget: " + (q.budget || "-"), "",
    q.message, "", "Reference: " + q.id,
    "Sheet: " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  ].join("\n");
  MailApp.sendEmail({ to: NOTIFY_TO, replyTo: q.email, subject: "New YENOH website enquiry: " + q.name, body: text, name: "YENOH Website" });
}

function doGet(e) {
  if (!authorized_(e && e.parameter && e.parameter.secret)) return json_({ ok: false, error: "unauthorized" });
  try {
    const items = rows_(sheet_()).map(function (r) { delete r._row; return r; });
    items.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    return json_({ ok: true, inquiries: items });
  } catch (err) {
    return json_({ ok: false, error: "server_error" });
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "bad_request" }); }
  if (!authorized_(body && body.secret)) return json_({ ok: false, error: "unauthorized" });

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sheet = sheet_();

    if (body.action === "add") {
      const q = body.inquiry || {};
      if (!/^inq_[A-Za-z0-9_-]+$/.test(String(q.id)) || !q.email || !q.message) return json_({ ok: false, error: "bad_request" });
      sheet.appendRow([q.id, q.createdAt, "new", q.name, q.email, q.phone, q.company,
        (q.projectTypes || []).join(", "), q.budget, q.message, ""].map(cell_));
      SpreadsheetApp.flush();
      let emailed = false;
      if (body.sendEmail !== false) {
        try { notify_(q); emailed = true; } catch (err) { console.error("Email failed: " + err); }
      }
      return json_({ ok: true, emailed: emailed });
    }

    if (body.action === "update" || body.action === "delete") {
      const match = rows_(sheet).filter(function (r) { return r.id === body.id; })[0];
      if (!match) return json_({ ok: false, error: "not_found" });
      if (body.action === "delete") { sheet.deleteRow(match._row); return json_({ ok: true }); }
      if (STATUSES.indexOf(body.status) === -1) return json_({ ok: false, error: "bad_status" });
      const now = new Date().toISOString();
      sheet.getRange(match._row, HEADERS.indexOf("status") + 1).setValue(body.status);
      sheet.getRange(match._row, HEADERS.indexOf("updatedAt") + 1).setValue(now);
      match.status = body.status; match.updatedAt = now; delete match._row;
      return json_({ ok: true, inquiry: match });
    }

    return json_({ ok: false, error: "unknown_action" });
  } catch (err) {
    return json_({ ok: false, error: "server_error" });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

// Run this once from the editor (select "authorize" > Run) to grant Sheet + email permissions and send a test email.
function authorize() {
  sheet_();
  MailApp.sendEmail(NOTIFY_TO, "YENOH enquiries script connected", "The enquiries Google Sheet can now send notifications.");
}
