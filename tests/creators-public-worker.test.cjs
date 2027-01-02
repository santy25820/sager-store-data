const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "workers/creadores/index.js"), "utf8"
).replace("export default {", "const worker = {") + "\nglobalThis.worker = worker;";

const origin = "https://sagerstore.mitiendanube.com";
const env = {
  SAGER_APPS_SCRIPT_URL: "https://script.google.com/macros/s/test/exec",
  SAGER_API_SECRET: "s".repeat(48),
  SAGER_CREATORS_TURNSTILE_SITE_KEY: "site-key-test"
};

function createWorker(fetchImpl = async () => new Response(JSON.stringify({success:true}), {
  status: 200, headers: {"Content-Type":"application/json"}
})) {
  const context = {fetch:fetchImpl, Response, Request, Headers, URL, TextEncoder, JSON, String, console};
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.worker;
}

function applicationRequest(body, requestOrigin = origin) {
  return new Request("https://worker.example/v1/applications", {
    method: "POST",
    headers: {"Content-Type":"application/json", "Origin":requestOrigin},
    body: JSON.stringify(body)
  });
}

const validBody = {
  requestId: "request-identifier-0001",
  application: {fullName:"Test Creator", email:"test@example.com"},
  turnstileToken: "turnstile-token"
};

test("public application Worker rejects missing and foreign origins before forwarding", async () => {
  let called = false;
  const worker = createWorker(async () => { called = true; return new Response("{}"); });
  const missing = await worker.fetch(applicationRequest(validBody, ""), env);
  const foreign = await worker.fetch(applicationRequest(validBody, "https://evil.example"), env);
  assert.equal(missing.status, 403);
  assert.equal(foreign.status, 403);
  assert.equal(called, false);
});

test("public application Worker permits preflight only for the official store origin", async () => {
  const worker = createWorker();
  const ok = await worker.fetch(new Request("https://worker.example/v1/applications", {
    method:"OPTIONS", headers:{Origin:origin}
  }), env);
  const denied = await worker.fetch(new Request("https://worker.example/v1/applications", {
    method:"OPTIONS", headers:{Origin:"https://evil.example"}
  }), env);
  assert.equal(ok.status, 204);
  assert.equal(denied.status, 403);
});

test("public application Worker returns only the configured public Turnstile site key", async () => {
  const worker = createWorker();
  const response = await worker.fetch(new Request("https://worker.example/v1/config", {
    headers:{Origin:origin}
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.turnstileSiteKey, env.SAGER_CREATORS_TURNSTILE_SITE_KEY);
  assert.equal(JSON.stringify(body).includes(env.SAGER_API_SECRET), false);
});

test("public application Worker rejects oversized bodies before contacting Apps Script", async () => {
  let called = false;
  const worker = createWorker(async () => { called = true; return new Response("{}"); });
  const response = await worker.fetch(applicationRequest({
    ...validBody, application:{text:"x".repeat(33 * 1024)}
  }), env);
  assert.equal(response.status, 413);
  assert.equal(called, false);
});

test("public application Worker forwards only the approved payload and server-side secret", async () => {
  let forwarded;
  const worker = createWorker(async (_url, options) => {
    forwarded = JSON.parse(options.body);
    return new Response(JSON.stringify({success:true, data:{applicationId:"test-id"}}), {
      status:200, headers:{"Content-Type":"application/json"}
    });
  });
  const response = await worker.fetch(applicationRequest({
    ...validBody, action:"admin.delete", _sagerAuth:"attacker-value", creatorId:"other-creator"
  }), env);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(forwarded.action, "creators.apply");
  assert.equal(forwarded._sagerAuth, env.SAGER_API_SECRET);
  assert.equal(forwarded.creatorId, undefined);
  assert.deepEqual(forwarded.application, validBody.application);
  assert.equal(body.data.applicationId, "test-id");
  assert.equal(JSON.stringify(body).includes(env.SAGER_API_SECRET), false);
});

test("public application Worker rejects malformed and incomplete payloads", async () => {
  const worker = createWorker();
  const malformed = await worker.fetch(new Request("https://worker.example/v1/applications", {
    method:"POST", headers:{"Content-Type":"application/json", Origin:origin}, body:"{"
  }), env);
  const incomplete = await worker.fetch(applicationRequest({requestId:"bad", application:{}, turnstileToken:""}, origin), env);
  assert.equal(malformed.status, 400);
  assert.equal(incomplete.status, 400);
});
