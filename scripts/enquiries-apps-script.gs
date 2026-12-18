/**
 * YENOH website enquiries: Google Apps Script for the enquiries Google Sheet.
 *
 * Setup (once):
 * 1. Open the Google Sheet, then Extensions > Apps Script. Paste this whole file, replacing what's there.
 * 2. Project Settings > Script properties > add  SECRET  = a long random password (same as ENQUIRY_SHEET_SECRET on Vercel).
 * 3. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone. Deploy and approve the permissions.
 * 4. Copy the Web app URL (https://script.google.com/macros/s/.../exec) into ENQUIRY_SHEET_WEBHOOK_URL on Vercel.
 */
const SHEET_NAME = "Enquiries";
const HEADERS = ["id", "createdAt", "status", "name", "email", "phone", "company", "projectTypes", "budget", "message", "updatedAt"];

function sheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// Stop spreadsheet formula injection from form text.
function cell_(value) {
  const text = value == null ? "" : String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function rows_(sheet) {
  const values = sheet.getDataRange().getValues();
  return values.slice(1).map(function (row, i) {
    const item = { _row: i + 2 };
    HEADERS.forEach(function (key, c) { item[key] = row[c] instanceof Date ? row[c].toISOString() : String(row[c]); });
    item.projectTypes = item.projectTypes ? item.projectTypes.split(", ") : [];
    return item;
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
    if (!secret || body.secret !== secret) return json_({ ok: false, error: "unauthorized" });
    lock.waitLock(10000);
    const sheet = sheet_();

    if (body.action === "add") {
      const q = body.inquiry || {};
      sheet.appendRow([q.id, q.createdAt, q.status || "new", q.name, q.email, q.phone, q.company,
        (q.projectTypes || []).join(", "), q.budget, q.message, ""].map(cell_));
      if (body.sendEmail && body.recipients && body.recipients.length) {
        const text = [
          "New enquiry from the YENOH website", "",
          "Name: " + q.name, "Email: " + q.email, "Phone: " + (q.phone || "-"), "Company: " + (q.company || "-"),
          "Project types: " + ((q.projectTypes || []).join(", ") || "-"), "Budget: " + (q.budget || "-"), "",
          q.message, "", "Reference: " + q.id,
        ].join("\n");
        MailApp.sendEmail({ to: body.recipients.join(","), replyTo: q.email, subject: "New YENOH website enquiry: " + q.name, body: text, name: "YENOH Website" });
      }
      return json_({ ok: true });
    }
    if (body.action === "list") {
      const items = rows_(sheet).map(function (r) { delete r._row; return r; }).reverse();
      return json_({ ok: true, inquiries: items });
    }
    if (body.action === "update" || body.action === "delete") {
      const match = rows_(sheet).filter(function (r) { return r.id === body.id; })[0];
      if (!match) return json_({ ok: false, error: "not_found" });
      if (body.action === "delete") { sheet.deleteRow(match._row); return json_({ ok: true }); }
      const now = new Date().toISOString();
      if (body.status) sheet.getRange(match._row, HEADERS.indexOf("status") + 1).setValue(cell_(body.status));
      sheet.getRange(match._row, HEADERS.indexOf("updatedAt") + 1).setValue(now);
      match.status = body.status || match.status; match.updatedAt = now; delete match._row;
      return json_({ ok: true, inquiry: match });
    }
    return json_({ ok: false, error: "unknown_action" });
  } catch (err) {
    return json_({ ok: false, error: "server_error" });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}
