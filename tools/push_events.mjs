/**
 * Push London events into the Full Stack site's KV store.
 *
 * Usage:  node tools/push_events.mjs events.json
 *
 * events.json = [{ "title", "date": "YYYY-MM-DD", "time": "18:00",
 *                  "venue": "London", "categories": ["AI"], "url", "source" }]
 *
 * - Merges by URL (no duplicates), keeps future events, drops past ones.
 * - Reads the Cloudflare token from CLOUDFLARE_API_TOKEN, or from the file
 *   named by CLOUDFLARE_TOKEN_FILE; it never prints the token.
 */
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const FILE = process.argv[2];
if (!FILE) { console.error("usage: node tools/push_events.mjs events.json"); process.exit(1); }

const ACC = process.env.CLOUDFLARE_ACCOUNT_ID;
const NS = process.env.CLOUDFLARE_KV_NAMESPACE_ID;
if (!ACC || !NS) {
  console.error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_KV_NAMESPACE_ID before running this script.");
  process.exit(1);
}
const API = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;

function readToken() {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN.trim();
  if (process.env.CLOUDFLARE_TOKEN_FILE) return readFileSync(process.env.CLOUDFLARE_TOKEN_FILE, "utf8").trim();
  throw new Error("Set CLOUDFLARE_API_TOKEN (or CLOUDFLARE_TOKEN_FILE) before running this script.");
}
const token = readToken();
const H = { Authorization: `Bearer ${token}` };

const kvGet = async (key) => {
  const r = await fetch(`${API}/values/${encodeURIComponent(key)}`, { headers: H });
  return r.ok ? await r.text() : null;
};
const kvPut = async (key, val) => {
  const r = await fetch(`${API}/values/${encodeURIComponent(key)}`, { method: "PUT", headers: H, body: val });
  if (!r.ok) throw new Error(`PUT ${key} -> ${r.status} ${await r.text()}`);
};

const clean = (e) => ({
  id: e.id || randomUUID(),
  title: String(e.title || "").slice(0, 200),
  date: String(e.date || "").slice(0, 10),
  time: String(e.time || "").slice(0, 20),
  venue: String(e.venue || "").slice(0, 120),
  categories: (Array.isArray(e.categories) ? e.categories : []).map((c) => String(c).slice(0, 30)).slice(0, 6),
  url: String(e.url || "").slice(0, 500),
  source: String(e.source || "").slice(0, 120),
  addedAt: e.addedAt || new Date().toISOString(),
});

const key = (e) => (e.url || e.title || "").toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");

const today = new Date().toISOString().slice(0, 10);

// existing
const indexRaw = await kvGet("events:index");
const ids = indexRaw ? JSON.parse(indexRaw) : [];
const existing = [];
for (const id of ids) {
  const raw = await kvGet("events:" + id);
  if (raw) { try { existing.push(JSON.parse(raw)); } catch (_) {} }
}

const seen = new Set(existing.map(key));
const incoming = JSON.parse(readFileSync(FILE, "utf8")).map(clean);

// keep future existing + not-yet-past, add new unique incoming
const merged = existing.filter((e) => !e.date || e.date >= today);
let added = 0;
for (const e of incoming) {
  if (!e.title || !e.date) continue;
  if (seen.has(key(e))) continue;
  seen.add(key(e));
  merged.push(e);
  added++;
}
merged.sort((a, b) => String(a.date).localeCompare(String(b.date)));

// write all
for (const e of merged) await kvPut("events:" + e.id, JSON.stringify(e));
await kvPut("events:index", JSON.stringify(merged.map((e) => e.id)));

// remove keys that are no longer in the list (past events)
const keep = new Set(merged.map((e) => e.id));
for (const id of ids) {
  if (!keep.has(id)) {
    await fetch(`${API}/values/${encodeURIComponent("events:" + id)}`, { method: "DELETE", headers: H });
  }
}

console.log(JSON.stringify({ added, total: merged.length, upcoming: merged.slice(0, 5).map((e) => `${e.date} ${e.title}`) }, null, 2));
