import { test } from "node:test";
import assert from "node:assert/strict";
import { callDesk, deskConfigured, parseInquiry } from "../src/utils/inquiries.mjs";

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

const env = { DESK_API_URL: "https://desk.yenoh.in", ENQUIRY_API_SECRET: "x".repeat(24) };

test("Desk is used only with an https URL and a long secret", async () => {
  assert.equal(deskConfigured(env), true);
  for (const bad of [{}, { ...env, DESK_API_URL: "http://desk.yenoh.in" }, { ...env, ENQUIRY_API_SECRET: "short" }]) {
    assert.equal(deskConfigured(bad), false);
    assert.equal((await callDesk("list", {}, { env: bad, send: () => assert.fail() })).ok, false);
  }
});

test("each action uses the right method, URL and bearer secret", async () => {
  const seen = [];
  const send = async (url, req) => {
    seen.push([req.method, url, req.headers.Authorization, req.body && JSON.parse(req.body)]);
    return Response.json({ ok: true });
  };
  await callDesk("add", { inquiry: { id: "inq_1" } }, { env, send });
  await callDesk("list", {}, { env, send });
  await callDesk("update", { id: "inq_1", status: "closed" }, { env, send });
  await callDesk("delete", { id: "inq_1" }, { env, send });
  const auth = "Bearer " + env.ENQUIRY_API_SECRET;
  assert.deepEqual(seen, [
    ["POST", "https://desk.yenoh.in/api/enquiries", auth, { inquiry: { id: "inq_1" } }],
    ["GET", "https://desk.yenoh.in/api/enquiries", auth, undefined],
    ["PATCH", "https://desk.yenoh.in/api/enquiries", auth, { id: "inq_1", status: "closed" }],
    ["DELETE", "https://desk.yenoh.in/api/enquiries?id=inq_1", auth, undefined],
  ]);
});

test("only an ok reply from Desk counts as saved", async () => {
  assert.equal((await callDesk("add", {}, { env, send: async () => Response.json({ ok: false, error: "unauthorized" }, { status: 401 }) })).reason, "desk_unauthorized");
  assert.equal((await callDesk("add", {}, { env, send: async () => new Response("<html>", { status: 500 }) })).reason, "desk_500");
  assert.equal((await callDesk("add", {}, { env, send: async () => { throw Error("offline"); } })).reason, "desk_unreachable");
});
