import { test } from "node:test";
import assert from "node:assert/strict";
import { inquiryMode, parseInquiry, sendInquiryEmail } from "../src/utils/inquiries.mjs";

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

test("routes only to grow@yenoh.in and uses the validated email as reply-to", async () => {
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
