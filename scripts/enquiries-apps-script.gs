/**
 * YENOH website enquiries: Google Apps Script web app for the Sheet "yenoh enquiries".
 * The secret lives only in Script properties (SECRET) and in Vercel (ENQUIRY_SHEET_SECRET), never in this file.
 *
 *   doPost  { secret, action: "add", inquiry, sendEmail }   append a row and email NOTIFY_TO
 *   doPost  { secret, action: "update", id, status }        change a row's Status (admin page)
 *   doPost  { secret, action: "delete", id }                remove a row (admin page)
 *   doGet   ?secret=...                                     list all enquiries, newest first
 *
 * Columns are found by header name (row 1), so their order can change. "ID" and "Updated" are
 * added at the end if missing: the admin page needs ID to change or delete a row.
 * Setup steps are in YENOH-CONTACT.md.
 */
const SPREADSHEET_ID = "1FB5NyABpMe3AtHtogHdTd-3LbzYygaEgV_BJDTPaQx4";
const NOTIFY_TO = "grow@yenoh.in";

// Sheet header -> enquiry field from the website.
const COLUMNS = {
  "Timestamp": "createdAt",
  "Name": "name",
  "Email": "email",
  "Phone": "phone",
  "Company": "company",
  "Service": "projectTypes",
  "Budget": "budget",
  "Message": "message",
  "Source page": "sourcePage",
  "Status": "status",
  "ID": "id",
  "Updated": "updatedAt",
};
// Status codes used by the admin page <-> what the Sheet shows.
const STATUS_LABELS = { new: "New", contacted: "Contacted", in_discussion: "In discussion", closed: "Closed" };

function sheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getSheets()[0];
}

// Returns { field: columnNumber }, adding any missing header at the end of row 1.
function columns_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  const map = {};
  Object.keys(COLUMNS).forEach(function (label) {
    let index = headers.indexOf(label);
    if (index === -1) {
      if (headers.length === 1 && headers[0] === "") headers.pop();
      headers.push(label);
      index = headers.length - 1;
      sheet.getRange(1, index + 1).setValue(label).setFontWeight("bold");
    }
    map[COLUMNS[label]] = index + 1;
  });
  if (sheet.getFrozenRows() === 0) sheet.setFrozenRows(1);
  return map;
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

function statusCode_(value) {
  const text = String(value || "").trim().toLowerCase();
  const code = Object.keys(STATUS_LABELS).filter(function (k) { return k === text || STATUS_LABELS[k].toLowerCase() === text; })[0];
  return code || "new";
}

// Reads every data row. Rows typed in by hand get an ID so the admin page can manage them.
function rows_(sheet, cols) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const values = sheet.getRange(2, 1, last - 1, sheet.getLastColumn()).getValues();
  const items = [];
  values.forEach(function (row, i) {
    const item = { _row: i + 2 };
    Object.keys(cols).forEach(function (field) {
      const v = row[cols[field] - 1];
      item[field] = v instanceof Date ? v.toISOString() : String(v);
    });
    if (!item.name && !item.email && !item.message) return;
    if (!item.id) {
      item.id = "inq_" + Utilities.getUuid();
      sheet.getRange(item._row, cols.id).setValue(item.id);
    }
    item.status = statusCode_(item.status);
    item.projectTypes = item.projectTypes ? item.projectTypes.split(", ") : [];
    items.push(item);
  });
  return items;
}

function notify_(q) {
  const text = [
    "New enquiry from the YENOH website", "",
    "Name: " + q.name, "Email: " + q.email, "Phone: " + (q.phone || "-"), "Company: " + (q.company || "-"),
    "Service: " + ((q.projectTypes || []).join(", ") || "-"), "Budget: " + (q.budget || "-"),
    "Source page: " + (q.sourcePage || "-"), "",
    q.message, "", "Reference: " + q.id,
    "Sheet: https://docs.google.com/spreadsheets/d/" + SPREADSHEET_ID + "/edit",
  ].join("\n");
  MailApp.sendEmail({ to: NOTIFY_TO, replyTo: q.email, subject: "New YENOH website enquiry: " + q.name, body: text, name: "YENOH Website" });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    return fn();
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "server_error" });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function doGet(e) {
  if (!authorized_(e && e.parameter && e.parameter.secret)) return json_({ ok: false, error: "unauthorized" });
  return withLock_(function () {
    const sheet = sheet_();
    const items = rows_(sheet, columns_(sheet)).map(function (r) { delete r._row; return r; });
    items.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    return json_({ ok: true, inquiries: items });
  });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "bad_request" }); }
  if (!authorized_(body && body.secret)) return json_({ ok: false, error: "unauthorized" });

  return withLock_(function () {
    const sheet = sheet_();
    const cols = columns_(sheet);

    if (body.action === "add") {
      const q = body.inquiry || {};
      if (!/^inq_[A-Za-z0-9_-]+$/.test(String(q.id)) || !q.email || !q.message) return json_({ ok: false, error: "bad_request" });
      const row = new Array(sheet.getLastColumn()).fill("");
      Object.keys(cols).forEach(function (field) {
        let v = q[field];
        if (field === "projectTypes") v = (q.projectTypes || []).join(", ");
        if (field === "status") v = STATUS_LABELS.new;
        if (field === "updatedAt") v = "";
        row[cols[field] - 1] = field === "createdAt" ? new Date(q.createdAt || Date.now()) : cell_(v);
      });
      sheet.appendRow(row);
      SpreadsheetApp.flush();
      let emailed = false;
      if (body.sendEmail !== false) {
        try { notify_(q); emailed = true; } catch (err) { console.error("Email failed: " + err); }
      }
      return json_({ ok: true, emailed: emailed });
    }

    if (body.action === "update" || body.action === "delete") {
      const match = rows_(sheet, cols).filter(function (r) { return r.id === body.id; })[0];
      if (!match) return json_({ ok: false, error: "not_found" });
      if (body.action === "delete") { sheet.deleteRow(match._row); return json_({ ok: true }); }
      if (!STATUS_LABELS[body.status]) return json_({ ok: false, error: "bad_status" });
      const now = new Date();
      sheet.getRange(match._row, cols.status).setValue(STATUS_LABELS[body.status]);
      sheet.getRange(match._row, cols.updatedAt).setValue(now);
      match.status = body.status; match.updatedAt = now.toISOString(); delete match._row;
      return json_({ ok: true, inquiry: match });
    }

    return json_({ ok: false, error: "unknown_action" });
  });
}

// Run once from the editor (select "authorize" > Run): grants Sheet + email permission,
// adds the ID / Updated headers, and sends a test email to NOTIFY_TO.
function authorize() {
  columns_(sheet_());
  MailApp.sendEmail(NOTIFY_TO, "YENOH enquiries script connected", "The yenoh enquiries Sheet can now send notifications.");
}
