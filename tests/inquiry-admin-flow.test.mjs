import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInquiryHandlers } from "../src/utils/inquiryHandlers.mjs";
import { localStore, sheetStore, inquiryStore } from "../src/utils/inquiryStore.mjs";

const sample = { name: "Synthetic QA", email: "test@example.invalid", message: "Test only" };
const endpoint = "https://example.invalid/api/inquiries";
const request = (data, method = "POST") => new Request(endpoint, { method, body: JSON.stringify(data) });
test("save, notify only afterwards, read on new instance, update, delete", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(),"yenoh-qa-")); t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let calls = 0;
  const handlers = createInquiryHandlers({ getStore: () => localStore(dir), authorized: async () => true, notifyAfterSave(row) {
    assert.equal(localStore(dir).list()[0].id, row.id); calls++; throw Error("synthetic notification error");
  } });
  const saved = await handlers.POST(request(sample)); assert.equal(saved.status, 201); assert.equal(calls, 1);
  const { id } = await saved.json();
  const list = await handlers.GET(); assert.match(list.headers.get("cache-control"), /no-store/);
  assert.equal((await list.json()).inquiries[0].id, id);
  assert.equal((await handlers.PATCH(request({ id, status: "closed" }, "PATCH"))).status, 200);
  assert.equal(localStore(dir).list()[0].status, "closed");
  assert.equal((await handlers.DELETE(new Request(endpoint+"?id="+id))).status, 200);
  assert.deepEqual(localStore(dir).list(), []);
});
test("storage error cannot send notification or return a false success", async () => {
  let notified = false;
  const h = createInquiryHandlers({ getStore: () => ({ insert:async () => { throw Error("fixture"); } }), notifyAfterSave: () => notified=true });
  const res = await h.POST(request(sample));
  assert.equal(res.status,503); assert.deepEqual(await res.json(),{success:false,error:"Message not delivered. Please try again."}); assert.equal(notified,false);
});
test("unauthenticated Admin reads and mutations are rejected before storage access", async () => {
  const h = createInquiryHandlers({ authorized:async () => false, getStore:() => assert.fail() });
  for (const method of ["GET","PATCH","DELETE"]) assert.equal((await h[method](new Request(endpoint))).status,401);
});
test("deployment missing Sheet cannot silently use a file or email", () => {
  assert.throws(()=>inquiryStore({ NODE_ENV:"development",VERCEL:"1",RESEND_API_KEY:"fixture" }));
  assert.throws(()=>inquiryStore({ NODE_ENV:"production" }));
});
test("a corrupt local store is not silently overwritten", t => {
  const dir = mkdtempSync(path.join(tmpdir(),"yenoh-qa-")); t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(path.join(dir,"inquiries.json"), "not json");
  assert.throws(()=>localStore(dir).insert(sample));
});
test("email cannot mask a failed Sheet append, nor run before save", async () => {
  let notify = 0; let saved;
  const make = ok => createInquiryHandlers({ getStore: () => sheetStore(async(action, payload) => {
    assert.equal(action, "add"); assert.equal(payload.sendEmail,false); if(ok) saved=payload.inquiry.id;
    return {ok, data:{ok}};
  }), notifyAfterSave: row => { assert.equal(row.id,saved); notify++; } });
  assert.equal((await make(false).POST(request(sample))).status,503); assert.equal(notify,0);
  assert.equal((await make(true).POST(request(sample))).status,201); assert.equal(notify,1);
});
test("Sheet list and status must reflect confirmed writes", async () => {
  await assert.rejects(sheetStore(async()=>({ok:true,data:{ok:true}})).list());
  await assert.rejects(sheetStore(async()=>({ok:true,data:{ok:true,inquiry:{id:"wrong",status:"new"}}})).update("id","closed"));
  assert.equal(await sheetStore(async()=>({ok:false,reason:"sheet_not_found"})).remove("missing"),false);
});
test("an autofilled honeypot cannot falsely display success", async()=>{
  const h=createInquiryHandlers({getStore:()=>assert.fail()}); assert.notEqual((await h.POST(request({...sample,website:"filled"}))).status,201);
});
test("Admin login and verification fail closed without private configuration", async ()=>{
  const previous = [process.env.ADMIN_PASSCODE, process.env.AUTH_SECRET];
  try {
    delete process.env.ADMIN_PASSCODE; delete process.env.AUTH_SECRET;
    const auth = await import("../src/utils/adminAuth.js?missing");
    assert.equal(auth.authConfigured,false); assert.equal(auth.validatePasscode("fixture"),false);
    assert.equal(auth.isAuthorized({get:()=>({value:"fixture"})}),false);
    assert.throws(()=>auth.generateSignedToken());
    process.env.ADMIN_PASSCODE="fixture-strong-test-only-passcode"; process.env.AUTH_SECRET="synthetic-auth-secret-only-for-this-test-1234";
    const good = await import("../src/utils/adminAuth.js?synthetic");
    assert.equal(good.authConfigured,true); assert.equal(good.validatePasscode(process.env.ADMIN_PASSCODE),true);
    assert.equal(good.verifySignedToken(good.generateSignedToken()),true);
  } finally {
    for (const [k,v] of Object.entries({ADMIN_PASSCODE:previous[0],AUTH_SECRET:previous[1]})) if (v===undefined) delete process.env[k]; else process.env[k]=v;
  }
});
