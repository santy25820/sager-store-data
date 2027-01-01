const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "workers/creadores-admin/index.js"), "utf8")
  .replace(/^import .*;\s*$/gm, "")
  .replace("export default {", "const worker = {") + "\nglobalThis.worker = worker;";

function createWorker(fetchImpl = async () => new Response(JSON.stringify({success:true,data:{}}), {
  status:200, headers:{"Content-Type":"application/json"}
})) {
  const context = {
    indexHtml:"<main>admin</main>", adminCss:"", adminJs:"",
    fetch:fetchImpl, Response, Request, Headers, URL, TextEncoder, JSON, String, console
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.worker;
}

const env = {
  SAGER_ADMIN_EMAIL:"santy25820@gmail.com",
  SAGER_APPS_SCRIPT_URL:"https://script.google.com/macros/s/test/exec",
  SAGER_API_SECRET:"x".repeat(48)
};
const allowed = { access:{ getIdentity:async()=>({email:"santy25820@gmail.com"}) } };

test("admin Worker denies requests without a validated Access identity", async()=>{
  const worker=createWorker();
  const response=await worker.fetch(new Request("https://admin.example/"),env,{});
  assert.equal(response.status,403);
});

test("admin Worker rejects identities outside the single administrator allowlist", async()=>{
  const worker=createWorker();
  const response=await worker.fetch(new Request("https://admin.example/"),env,{
    access:{getIdentity:async()=>({email:"intruso@example.com"})}
  });
  assert.equal(response.status,403);
});

test("admin Worker checks Origin before forwarding POST operations", async()=>{
  let called=false;
  const worker=createWorker(async()=>{called=true;return new Response("{}");});
  const response=await worker.fetch(new Request("https://admin.example/api/admin/applications/review",{
    method:"POST",headers:{"Content-Type":"application/json","Origin":"https://evil.example"},body:"{}"
  }),env,allowed);
  assert.equal(response.status,403);
  assert.equal(called,false);
});

test("admin Worker rejects oversized POST bodies before contacting Apps Script", async()=>{
  let called=false;
  const worker=createWorker(async()=>{called=true;return new Response("{}");});
  const response=await worker.fetch(new Request("https://admin.example/api/admin/applications/review",{
    method:"POST",headers:{"Content-Type":"application/json","Origin":"https://admin.example"},
    body:JSON.stringify({value:"x".repeat(2.3*1024*1024)})
  }),env,allowed);
  assert.equal(response.status,413);
  assert.equal(called,false);
});

test("admin Worker forwards authenticated requests server-to-server without exposing secrets to the browser", async()=>{
  let forwarded;
  const worker=createWorker(async(_url,options)=>{
    forwarded=JSON.parse(options.body);
    return new Response(JSON.stringify({success:true,data:{ok:true}}),{
      status:200,headers:{"Content-Type":"application/json"}
    });
  });
  const response=await worker.fetch(new Request("https://admin.example/api/admin/overview",{
    method:"POST",headers:{"Content-Type":"application/json","Origin":"https://admin.example"},
    body:JSON.stringify({filter:"pending"})
  }),env,allowed);
  assert.equal(response.status,200);
  assert.equal(forwarded.action,"creators.admin");
  assert.equal(forwarded.adminEmail,"santy25820@gmail.com");
  assert.equal(forwarded._sagerAuth,env.SAGER_API_SECRET);
  assert.deepEqual(forwarded.data,{filter:"pending"});
});


test("portal proxy always binds the creator identity from the authenticated D1 session",()=>{
  const portal=fs.readFileSync(path.join(__dirname,"..","workers/creadores-portal/index.js"),"utf8");
  assert.match(portal,/JSON\.stringify\(\{ action, \.\.\.body, creatorId: account\.creator_id, _sagerAuth: apiSecret \}\)/);
});
