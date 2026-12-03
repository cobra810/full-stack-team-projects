/**
 * API tests for the Cloudflare Pages Function in functions/api/[[path]].js
 *
 * The function is a plain module exporting `onRequest(context)`, so it can be
 * unit-tested in Node with a tiny in-memory KV mock — no Cloudflare account,
 * no network. Run with:  npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].js";

const USER = "Full Stack";
// A throw-away password used only by these tests. The real group password hash
// is a secret stored in the environment (GROUP_PASS_SHA256), so no real
// credential is ever committed to the repository.
const PASS = "test-only-password";
const AUTH = { user: USER, pass: PASS };

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const TEST_HASH = await sha256hex(PASS);

/** Minimal in-memory replacement for Cloudflare KV. */
class MemKV {
  constructor() { this.map = new Map(); }
  async get(k) { return this.map.has(k) ? this.map.get(k) : null; }
  async put(k, v) { this.map.set(k, v); }
  async delete(k) { this.map.delete(k); }
  async list(opts = {}) {
    const p = opts.prefix || "";
    return { keys: [...this.map.keys()].filter((k) => k.startsWith(p)).map((name) => ({ name })) };
  }
}

const makeEnv = () => ({ PROJECTS_KV: new MemKV(), GROUP_USER: USER, GROUP_PASS_SHA256: TEST_HASH });

/** Build a Request/context the way Pages would call onRequest. */
function call(env, method, path, { body, user, pass } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (user) headers["X-Group-User"] = user;
  if (pass) headers["X-Group-Pass"] = pass;
  const request = new Request("https://site.test" + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const rest = path.replace(/^\/api\/?/, "");
  return onRequest({ request, env, params: { path: rest ? rest.split("/") : [] } });
}

const read = async (res) => ({ status: res.status, data: await res.json() });

/* ------------------------- auth ------------------------- */

test("verify: accepts the group credentials and rejects a wrong password", async () => {
  const env = makeEnv();
  assert.equal((await call(env, "POST", "/api/verify", { body: { user: USER, pass: PASS } })).status, 200);
  assert.equal((await call(env, "POST", "/api/verify", { body: { user: USER, pass: "nope" } })).status, 401);
  assert.equal((await call(env, "POST", "/api/verify", { body: { user: "someone", pass: PASS } })).status, 401);
});

test("writes are refused without valid credentials", async () => {
  const env = makeEnv();
  assert.equal((await call(env, "POST", "/api/projects", { body: { name: "X" } })).status, 401);
  assert.equal((await call(env, "POST", "/api/tools", { body: { name: "X", url: "https://x" } })).status, 401);
  assert.equal(
    (await call(env, "POST", "/api/tools", { body: { name: "X", url: "https://x" }, user: USER, pass: "bad" })).status,
    401,
  );
});

test("fail closed: no password hash in the environment means no writes", async () => {
  const env = { PROJECTS_KV: new MemKV(), GROUP_USER: USER };
  assert.equal((await call(env, "POST", "/api/projects", { body: { name: "X" }, ...AUTH })).status, 401);
  assert.equal((await call(env, "GET", "/api/contact", AUTH)).status, 401);
});

/* ------------------------- projects ------------------------- */

test("projects: public read, member create/update/delete", async () => {
  const env = makeEnv();
  let r = await read(await call(env, "GET", "/api/projects"));
  assert.deepEqual(r.data, []);

  const created = await read(await call(env, "POST", "/api/projects", {
    body: { name: "Demo", author: "Ann", tags: ["js", "ai"], description: "x" }, ...AUTH,
  }));
  assert.equal(created.status, 201);
  assert.equal(created.data.name, "Demo");
  assert.deepEqual(created.data.tags, ["js", "ai"]);
  const id = created.data.id;

  r = await read(await call(env, "GET", "/api/projects"));
  assert.equal(r.data.length, 1);

  const updated = await read(await call(env, "PUT", "/api/projects/" + id, { body: { name: "Demo 2" }, ...AUTH }));
  assert.equal(updated.data.name, "Demo 2");

  assert.equal((await call(env, "DELETE", "/api/projects/" + id, AUTH)).status, 200);
  r = await read(await call(env, "GET", "/api/projects"));
  assert.equal(r.data.length, 0);
});

test("projects: oversized images are dropped, valid ones are kept", async () => {
  const env = makeEnv();
  const big = "data:image/jpeg;base64," + "A".repeat(3_000_001);
  const small = "data:image/jpeg;base64,AAAA";
  const a = await read(await call(env, "POST", "/api/projects", { body: { name: "Big", image: big }, ...AUTH }));
  assert.equal(a.data.image, "");
  const b = await read(await call(env, "POST", "/api/projects", { body: { name: "Small", image: small }, ...AUTH }));
  assert.equal(b.data.image, small);
});

/* ------------------------- tools ------------------------- */

test("tools: public read, member create/update/delete and validation", async () => {
  const env = makeEnv();
  let r = await read(await call(env, "GET", "/api/tools"));
  assert.deepEqual(r.data, []);

  // missing fields
  assert.equal((await call(env, "POST", "/api/tools", { body: { name: "NoUrl" }, ...AUTH })).status, 400);

  const created = await read(await call(env, "POST", "/api/tools", {
    body: { name: "GitHub", url: "https://github.com", tags: ["Dev"], author: "Bot" }, ...AUTH,
  }));
  assert.equal(created.status, 201);
  const id = created.data.id;

  r = await read(await call(env, "GET", "/api/tools"));
  assert.equal(r.data.length, 1);
  assert.equal(r.data[0].name, "GitHub");

  const upd = await read(await call(env, "PUT", "/api/tools/" + id, { body: { name: "GitHub (updated)" }, ...AUTH }));
  assert.equal(upd.data.name, "GitHub (updated)");

  assert.equal((await call(env, "DELETE", "/api/tools/" + id, AUTH)).status, 200);
  r = await read(await call(env, "GET", "/api/tools"));
  assert.equal(r.data.length, 0);
});

/* ------------------------- board ------------------------- */

test("board: public read, member post/delete", async () => {
  const env = makeEnv();
  let r = await read(await call(env, "GET", "/api/board"));
  assert.deepEqual(r.data, []);

  // empty post rejected
  assert.equal((await call(env, "POST", "/api/board", { body: { text: "" }, ...AUTH })).status, 400);

  const p = await read(await call(env, "POST", "/api/board", { body: { author: "Ann", text: "Hello" }, ...AUTH }));
  assert.equal(p.status, 201);

  r = await read(await call(env, "GET", "/api/board"));
  assert.equal(r.data.length, 1);
  assert.equal(r.data[0].text, "Hello");

  assert.equal((await call(env, "DELETE", "/api/board/" + p.data.id, AUTH)).status, 200);
  r = await read(await call(env, "GET", "/api/board"));
  assert.equal(r.data.length, 0);
});

/* ------------------------- contact / inquiries ------------------------- */

test("contact: public submit validates email; list is member-only", async () => {
  const env = makeEnv();
  // bad email
  assert.equal((await call(env, "POST", "/api/contact", { body: { name: "A", email: "bad", message: "hi" } })).status, 400);
  // missing fields
  assert.equal((await call(env, "POST", "/api/contact", { body: { name: "A" } })).status, 400);
  // good
  const ok = await read(await call(env, "POST", "/api/contact", {
    body: { name: "A", email: "a@b.com", org: "Co", message: "hi" },
  }));
  assert.equal(ok.status, 201);

  // list requires auth
  assert.equal((await call(env, "GET", "/api/contact")).status, 401);
  const list = await read(await call(env, "GET", "/api/contact", AUTH));
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].email, "a@b.com");

  // delete
  assert.equal((await call(env, "DELETE", "/api/contact/" + list.data[0].id, AUTH)).status, 200);
  const after = await read(await call(env, "GET", "/api/contact", AUTH));
  assert.equal(after.data.length, 0);
});

/* ------------------------- events / misc ------------------------- */

test("events: public read returns a list", async () => {
  const env = makeEnv();
  const r = await read(await call(env, "GET", "/api/events"));
  assert.deepEqual(r.data, []);
});

test("unknown route and missing storage are handled", async () => {
  const env = makeEnv();
  assert.equal((await call(env, "GET", "/api/nope", AUTH)).status, 404);
  const noKv = await call({}, "GET", "/api/projects");
  assert.equal(noKv.status, 503);
});
