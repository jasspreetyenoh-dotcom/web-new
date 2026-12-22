import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createInquiryHandlers } from "../src/utils/inquiryHandlers.mjs";
import { localStore, sheetStore, enquiryStore, combineStores } from "../src/utils/enquiryBackends.mjs";
import { createBlobStore } from "../src/utils/inquiryStore.js";
import { JOIN_CREATIVE_TYPE, ENQUIRY_RETRY_MESSAGE, enquiryFailureMessage, hasSavedEnquiry, isCreativeApplication } from "../src/utils/enquirySubmission.mjs";

const sample = { name:"Synthetic QA",email:"test@example.invalid",message:"Test only" };
const route = "https://example.invalid/api/inquiries";
const req=(method,data,url=route)=>new Request(url,{method,...(data?{body:JSON.stringify(data)}:{})});

function sheetFixture() {
  const rows=[]; let fail=false;
  const table={
    appendRow(row) { if(fail) throw new Error("test outage"); rows.push(Array.from(row)); },
    getLastRow:()=>rows.length, getDataRange:()=>({getValues:()=>rows.map(r=>r.slice())}),
    deleteRow:i=>rows.splice(i-1,1), getRange:(row,col)=>({setValue:value=>rows[row-1][col-1]=value})
  };
  const globals={
    SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:()=>table})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:()=> "fixture"})},
    ContentService:{MimeType:{JSON:"json"},createTextOutput:value=>({setMimeType:()=>value})},
    MailApp:{sendEmail(){assert.fail("Sheet must never send email");}},
  };
  vm.createContext(globals);
  vm.runInContext(readFileSync(new URL("../scripts/enquiries-apps-script.gs",import.meta.url),"utf8"),globals);
  return { rows, outage:()=>{fail=true;}, restore:()=>{fail=false;},
    store:sheetStore(async (action,data)=>{
      if(fail) return {ok:false,reason:"synthetic_outage"};
      const raw=globals.doPost({postData:{contents:JSON.stringify({ ...data,action,secret:"fixture" })}});
      const reply=JSON.parse(raw);
      return reply.ok?{ok:true,data:reply}:{ok:false,reason:"sheet_"+reply.error};
    })
  };
}

function blobFixture() {
  const memory=new Map(); let count=0;
  const api={
    async get(key,opt) {
      assert.equal(opt.access,"private");assert.equal(opt.useCache,false);
      const item=memory.get(key);
      return item?{stream:new Response(item.value).body,blob:{etag:item.etag}}:null;
    },
    async put(pathname,value,opt) {
      assert.equal(opt.access,"private");assert.equal(opt.addRandomSuffix,false);
      const item=memory.get(pathname);
      if(item){assert.equal(opt.ifMatch,item.etag);assert.equal(opt.allowOverwrite,true);}
      else { assert.equal(opt.ifMatch,undefined); assert.equal(opt.allowOverwrite,undefined); }
      memory.set(pathname,{value,etag:"fixture_"+ ++count});
      return {pathname};
    },
    async list({prefix,cursor}) {
      assert.equal(prefix,"yenoh/inquiries/");
      const index=cursor?Number(cursor):0, keys=[...memory.keys()];
      // Exercise cursor following even with just two records.
      return {blobs:keys.slice(index,index+1).map(pathname=>({pathname})),cursor:index+1<keys.length?String(index+1):undefined};
    },
    async del(key,opt){assert.equal(opt.ifMatch,memory.get(key).etag);memory.delete(key);}
  };
  return { api, memory, store:createBlobStore(api) };
}

test("Sheet and private Blob saves appear together in authenticated Admin; both support status changes and deletion",async()=>{
  const sheet=sheetFixture(),blob=blobFixture(),getStore=()=>combineStores({sheet:sheet.store,blob:blob.store});
  let notificationCount=0;
  const handler=createInquiryHandlers({getStore,authorized:async()=>true,notifyAfterSave:()=>{notificationCount++;}});
  const submit=async name=> {const res=await handler.POST(req("POST",{...sample,name})); assert.equal(res.status,201); return (await res.json()).id;};
  const sheetId=await submit("Sheet record");assert.equal(sheet.rows.length,2);assert.equal(blob.memory.size,0);
  sheet.outage();
  const blobId=await submit("Blob fallback");await submit("Another Blob fallback");
  const partial=await(await handler.GET()).json();assert.equal(partial.partial,true);assert.equal(partial.inquiries.length,2);
  sheet.restore();
  const response=await handler.GET();assert.match(response.headers.get("cache-control"),/private, no-store/);
  const complete=await response.json();assert.equal(complete.partial,false);assert.equal(complete.inquiries.length,3);
  for(const id of [sheetId,blobId]){
    const patch=await handler.PATCH(req("PATCH",{id,status:"contacted"}));assert.equal(patch.status,200);
    assert.equal((await(await handler.GET()).json()).inquiries.find(item=>item.id===id)?.status,"contacted");
    assert.equal((await handler.DELETE(req("DELETE",null,route+"?id="+id))).status,200);
  }
  assert.equal((await(await handler.GET()).json()).inquiries.length,1);
  assert.equal(notificationCount,3);
});

test("email-capable transport cannot rescue a rejected Sheet and unconfirmed Blob save",async()=>{
  const blob=blobFixture(),sheet=sheetFixture();sheet.outage();
  let notified=0;
  const getStore=()=>combineStores({sheet:sheet.store,blob:createBlobStore({...blob.api,put:async()=>({pathname:"invalid-receipt"})})});
  const handler=createInquiryHandlers({getStore,notifyAfterSave:()=>{notified++;return {ok:true}}});
  const response=await handler.POST(req("POST",sample));
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{success:false,error:"Message not delivered. Please try again."});
  assert.equal(notified,0);assert.equal(blob.memory.size,0);
});

test("Blob-only Preview and Sheet-only Preview do not need Resend",async()=>{
  for(const backends of [{blob:blobFixture().store},{sheet:sheetFixture().store}]) {
    const handler=createInquiryHandlers({getStore:()=>combineStores(backends),authorized:async()=>true});
    assert.equal((await handler.POST(req("POST",sample))).status,201);
    assert.equal((await(await handler.GET()).json()).inquiries.length,1);
  }
});

test("an ambiguous duplicate is shown once and deleting removes both copies",async()=>{
  const sheet=sheetFixture(),blob=blobFixture();
  const row={...sample,id:"inq_same_id",createdAt:"2026-12-18T00:00:00Z",status:"new"};
  await sheet.store.insert(row);await blob.store.insert({...row,status:"contacted"});
  const store=combineStores({sheet:sheet.store,blob:blob.store});
  assert.deepEqual((await store.list()).inquiries,[{...row,status:"contacted"}]);
  assert.equal(await store.remove(row.id),true);
  assert.deepEqual((await store.list()).inquiries,[]);
});

test("protected Admin operations reject unauthenticated access before looking up storage",async()=>{
  const h=createInquiryHandlers({authorized:async()=>false,getStore:()=>assert.fail()});
  for(const method of ["GET","PATCH","DELETE"])assert.equal((await h[method](req(method))).status,401);
});

test("Vercel and other production deployments cannot reach local file fallback",()=>{
  assert.throws(()=>enquiryStore({env:{VERCEL:"1",NODE_ENV:"development",RESEND_API_KEY:"fixture"}}));
  assert.throws(()=>enquiryStore({env:{NODE_ENV:"production",YENOH_INQUIRY_MODE:"file",YENOH_INQUIRY_DATA_DIR:"/tmp"}}));
});

test("a honeypot submission has no receipt, storage or notification",async()=>{
  const h=createInquiryHandlers({getStore:()=>assert.fail(),notifyAfterSave:()=>assert.fail()});
  const data=await(await h.POST(req("POST",{...sample,website:"filled"}))).json();
  assert.equal(data.id,undefined);
});

test("a corrupt development file is not silently overwritten",t=>{
  const dir=mkdtempSync(path.join(tmpdir(),"yenoh-qa-"));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(path.join(dir,"inquiries.json"),"not json");assert.throws(()=>localStore(dir).insert(sample));
});

test("Admin fails closed without configured authentication",async()=>{
  const previous=[process.env.ADMIN_PASSCODE,process.env.AUTH_SECRET];
  try{
    delete process.env.ADMIN_PASSCODE;delete process.env.AUTH_SECRET;
    const auth=await import("../src/utils/adminAuth.js?missing");
    assert.equal(auth.authConfigured,false);assert.equal(auth.validatePasscode("fixture"),false);
    assert.equal(auth.isAuthorized({get:()=>({value:"fixture"})}),false);
    assert.throws(()=>auth.generateSignedToken());
    process.env.ADMIN_PASSCODE="fixture-strong-test-only-passcode";process.env.AUTH_SECRET="synthetic-auth-secret-only-for-this-test-1234";
    const good=await import("../src/utils/adminAuth.js?synthetic");
    assert.equal(good.authConfigured,true);assert.equal(good.verifySignedToken(good.generateSignedToken()),true);
  }finally{
    for(const [k,v] of Object.entries({ADMIN_PASSCODE:previous[0],AUTH_SECRET:previous[1]}))if(v===undefined)delete process.env[k];else process.env[k]=v;
  }
});

test("both forms require a durable receipt and otherwise show the same retry message",()=>{
  assert.equal(hasSavedEnquiry({status:201},{success:true,id:"inq_saved"}),true);
  for(const [status,data] of [[201,{success:true}],[201,{success:true,id:123}],[200,{success:true,id:"inq_saved"}],[503,{success:false}],[502,undefined]]) {
    assert.equal(hasSavedEnquiry({status},data),false);
    assert.equal(enquiryFailureMessage({status},data),ENQUIRY_RETRY_MESSAGE);
  }
  assert.equal(enquiryFailureMessage({status:400},{error:"A valid email address is required."}),"A valid email address is required.");
});

test("ordinary Contact and Join as Creative records survive a new Admin handler, and only the application is tagged",async()=>{
  const application={...sample,name:"Synthetic applicant",company:"Join as Creative — Video Editor",phone:"+910000000000",projectTypes:[JOIN_CREATIVE_TYPE,"Freelance"],message:"JOIN AS CREATIVE — application\nRoles: Video Editor\nPortfolio: https://example.invalid/portfolio"};
  for(const providers of [{sheet:sheetFixture().store},{blob:blobFixture().store}]) {
    const getStore=()=>combineStores(providers);
    const submit=createInquiryHandlers({getStore});
    const contactRes=await submit.POST(req("POST",{...sample,projectTypes:["Website Design"]}));
    const applicationRes=await submit.POST(req("POST",application));
    const contactReceipt=await contactRes.json(), appReceipt=await applicationRes.json();
    assert.ok(hasSavedEnquiry(contactRes,contactReceipt));
    assert.ok(hasSavedEnquiry(applicationRes,appReceipt));
    assert.notEqual(contactReceipt.id,appReceipt.id);
    const freshAdmin=createInquiryHandlers({getStore,authorized:async()=>true});
    const list=(await(await freshAdmin.GET()).json()).inquiries;
    assert.equal(list.length,2);
    const restoredApplication=list.find(row=>row.id===appReceipt.id), restoredContact=list.find(row=>row.id===contactReceipt.id);
    assert.equal(isCreativeApplication(restoredApplication),true);
    assert.equal(isCreativeApplication(restoredContact),false);
    assert.deepEqual(restoredApplication.projectTypes,application.projectTypes);
    assert.equal(restoredApplication.message,application.message);
  }
});
