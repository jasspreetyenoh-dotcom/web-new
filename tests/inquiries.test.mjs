import { test } from "node:test";
import assert from "node:assert/strict";
import { callSheet, enquiryRecipients, parseInquiry, sendInquiryEmail } from "../src/utils/inquiries.mjs";

const sample = { name: " Demo Name ", email: "Demo@example.com", company: "Example", projectTypes: ["Website Design", "Website Design"], message: "Pilot project" };

test("normalizes fields and deduplicates services", () => {
  const { value } = parseInquiry(sample);
  assert.equal(value.name, "Demo Name");
  assert.equal(value.email, "demo@example.com");
  assert.deepEqual(value.projectTypes, ["Website Design"]);
  assert.match(value.id, /^inq_/);
});

test("validates field types, size, message and a single email address", () => {
  for (const body of [null, [], { ...sample, email: "invalid" }, { ...sample, email: "some@example.com\nother@example.com" }, { ...sample, message: " " }, { ...sample, phone: [] }, { ...sample, name: "x".repeat(121) }, { ...sample, projectTypes: [2] }]) assert.equal(typeof parseInquiry(body).error, "string");
});

test("routes to the default recipients and uses the validated email as reply-to", async () => {
  const { value } = parseInquiry(sample);
  const sent = await sendInquiryEmail(value, {
    env: { RESEND_API_KEY: "fixture", YENOH_INQUIRY_FROM: "YENOH <sender@yenoh.in>" },
    send: async (url, request) => {
      assert.equal(url, "https://api.resend.com/emails");
      const input = JSON.parse(request.body);
      assert.deepEqual(input.to, ["grow@yenoh.in"]);
      assert.equal(input.reply_to, "demo@example.com");
      assert.equal(input.from, "YENOH <sender@yenoh.in>");
      assert.equal(input.html, undefined);
      assert.equal(request.headers["Idempotency-Key"], value.id);
      return Response.json({ id: "synthetic-receipt" });
    },
  });
  assert.deepEqual(sent, { ok: true });
});

test("missing configuration or provider failure never reports success", async () => {
  const { value } = parseInquiry(sample);
  assert.deepEqual(await sendInquiryEmail(value, { env: {}, send: () => assert.fail() }), { ok: false, reason: "not_configured" });
  for (const reply of [new Response(null, { status: 500 }), Response.json({})]) assert.equal((await sendInquiryEmail(value, { env: { RESEND_API_KEY: "fixture" }, send: async () => reply })).ok, false);
  assert.equal((await sendInquiryEmail(value, { env: { RESEND_API_KEY: "fixture" }, send: async () => { throw Error("offline"); } })).ok, false);
});

test("ENQUIRY_EMAILS is a comma-separated list, invalid entries dropped", () => {
  assert.deepEqual(enquiryRecipients({ ENQUIRY_EMAILS: " grow@yenoh.in, A@x.com ,bad, a@x.com" }), ["grow@yenoh.in", "a@x.com"]);
  assert.deepEqual(enquiryRecipients({}), ["grow@yenoh.in"]);
});

test("sheet list is a GET with the secret, writes are POSTs, only ok counts as success", async () => {
  const env = { ENQUIRY_SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/x/exec", ENQUIRY_SHEET_SECRET: "s e/cret" };
  assert.equal((await callSheet("list", {}, { env: {}, send: () => assert.fail() })).ok, false);
  assert.equal((await callSheet("list", {}, { env: { ...env, ENQUIRY_SHEET_WEBHOOK_URL: "https://evil.example/x" }, send: () => assert.fail() })).ok, false);
  const list = await callSheet("list", {}, { env, send: async (url, req) => {
    assert.equal(req.method, "GET");
    assert.equal(req.body, undefined);
    assert.equal(new URL(url).searchParams.get("secret"), "s e/cret");
    return Response.json({ ok: true, inquiries: [] });
  } });
  assert.equal(list.ok, true);
  const add = await callSheet("add", { inquiry: { id: "inq_1" } }, { env, send: async (url, req) => {
    assert.equal(req.method, "POST");
    assert.equal(new URL(url).search, "");
    const body = JSON.parse(req.body);
    assert.equal(body.secret, "s e/cret");
    assert.equal(body.action, "add");
    return Response.json({ ok: true });
  } });
  assert.equal(add.ok, true);
  assert.equal((await callSheet("list", {}, { env, send: async () => Response.json({ ok: false, error: "unauthorized" }) })).reason, "sheet_unauthorized");
  assert.equal((await callSheet("list", {}, { env, send: async () => { throw Error("offline"); } })).ok, false);
});
