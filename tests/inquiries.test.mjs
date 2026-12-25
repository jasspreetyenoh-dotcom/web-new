import { test } from "node:test";
import assert from "node:assert/strict";
import { askDeskToThankApplicant, callSheet, enquiryRecipients, inquiryMode, parseInquiry, sendInquiryEmail, sendInquiryToDesk } from "../src/utils/inquiries.mjs";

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

test("production uses email on Vercel and file requires an explicit durable directory elsewhere", () => {
  assert.equal(inquiryMode({ VERCEL: "1", YENOH_INQUIRY_MODE: "file", YENOH_INQUIRY_DATA_DIR: "/var/data" }), "email");
  assert.equal(inquiryMode({ NODE_ENV: "production" }), "email");
  assert.equal(inquiryMode({ NODE_ENV: "production", YENOH_INQUIRY_MODE: "file", YENOH_INQUIRY_DATA_DIR: "/var/data" }), "file");
  assert.equal(inquiryMode({ NODE_ENV: "development" }), "file");
});

test("routes to the default recipients and uses the validated email as reply-to", async () => {
  const { value } = parseInquiry(sample);
  const sent = await sendInquiryEmail(value, {
    env: { RESEND_API_KEY: "fixture", YENOH_INQUIRY_FROM: "YENOH <sender@yenoh.in>" },
    send: async (url, request) => {
      assert.equal(url, "https://api.resend.com/emails");
      const input = JSON.parse(request.body);
      assert.deepEqual(input.to, ["grow@yenoh.in", "workasjaspreet@gmail.com"]);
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
  assert.deepEqual(enquiryRecipients({}), ["grow@yenoh.in", "workasjaspreet@gmail.com"]);
});

test("sheet calls send the secret and only report success on ok", async () => {
  const env = { ENQUIRY_SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/x/exec", ENQUIRY_SHEET_SECRET: "s" };
  assert.equal((await callSheet("list", {}, { env: {}, send: () => assert.fail() })).ok, false);
  assert.equal((await callSheet("list", {}, { env: { ...env, ENQUIRY_SHEET_WEBHOOK_URL: "https://evil.example/x" }, send: () => assert.fail() })).ok, false);
  const ok = await callSheet("list", {}, { env, send: async (url, req) => { assert.equal(JSON.parse(req.body).secret, "s"); return Response.json({ ok: true, inquiries: [] }); } });
  assert.equal(ok.ok, true);
  assert.equal((await callSheet("list", {}, { env, send: async () => Response.json({ ok: false, error: "bad" }) })).ok, false);
});

test("asks Desk to thank applicants only, and passes on nothing but the reference and address", async () => {
  const { value } = parseInquiry({ ...sample, projectTypes: ["Join as Creative", "Freelance"] });
  const env = { LEADS_SECRET: "s", DESK_URL: "https://desk.example/" };
  const sent = await askDeskToThankApplicant(value, {
    env,
    send: async (url, req) => {
      assert.equal(url, "https://desk.example/api/applications");
      assert.equal(req.headers.Authorization, "Bearer s");
      assert.deepEqual(JSON.parse(req.body), { id: value.id, email: value.email });
      return Response.json({ ok: true });
    },
  });
  assert.deepEqual(sent, { ok: true });
  assert.equal((await askDeskToThankApplicant(parseInquiry(sample).value, { env, send: () => assert.fail() })).reason, "not_needed");
  assert.equal((await askDeskToThankApplicant(value, { env: {}, send: () => assert.fail() })).ok, false);
  assert.equal((await askDeskToThankApplicant(value, { env, send: async () => { throw Error("offline"); } })).reason, "desk_unreachable");
});

test("sends client enquiries to Desk with the secret, but not job applications", async () => {
  const { value } = parseInquiry(sample);
  const env = { LEADS_SECRET: "s", DESK_URL: "https://desk.example/" };
  const sent = await sendInquiryToDesk(value, {
    env,
    send: async (url, req) => {
      assert.equal(url, "https://desk.example/api/leads");
      assert.equal(req.headers.Authorization, "Bearer s");
      assert.equal(JSON.parse(req.body).inquiry.id, value.id);
      return Response.json({ ok: true, id: 1 });
    },
  });
  assert.deepEqual(sent, { ok: true });
  assert.equal((await sendInquiryToDesk(value, { env: {}, send: () => assert.fail() })).ok, false);
  assert.equal((await sendInquiryToDesk({ ...value, projectTypes: ["Join as Creative"] }, { env, send: () => assert.fail() })).reason, "not_a_lead");
  assert.equal((await sendInquiryToDesk(value, { env, send: async () => new Response(null, { status: 401 }) })).reason, "desk_401");
  assert.equal((await sendInquiryToDesk(value, { env, send: async () => { throw Error("offline"); } })).reason, "desk_unreachable");
});
