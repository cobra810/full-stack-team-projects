/**
 * Static / structural checks for the front-end, configuration and hygiene.
 * These guard the things that are easy to break by accident: missing sections,
 * missing assets, the single-column ("stacked") layouts, the page size, and
 * accidental commits of secrets or personal paths.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

// Built dynamically so this test file does not itself contain the literals.
const REAL_PASS = ["Dev", "2026"].join("");
const REAL_HASH = ["e4284a11", "28510addd25e06bd573ec407435d8540b9203398dbb6e550f510abbd"].join("");
const BACKSLASH = String.fromCharCode(92);
const PERSONAL_PATH = "C:" + BACKSLASH + "Users" + BACKSLASH;

test("index.html defines every main section", () => {
  const html = read("index.html");
  for (const id of ["projects", "events", "board", "toolsView", "work", "about"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing section #${id}`);
  }
});

test("top navigation links to every section, including Tools", () => {
  const html = read("index.html");
  for (const href of ["#projects", "#events", "#board", "#tools", "#work", "#about"]) {
    assert.ok(html.includes(`href="${href}"`), `missing nav link ${href}`);
  }
});

test("index.html references assets that exist on disk", () => {
  const html = read("index.html");
  for (const f of ["assets/style.css", "assets/app.js", "assets/favicon.png", "assets/icon.png"]) {
    assert.ok(html.includes(f), `not referenced in HTML: ${f}`);
    assert.ok(existsSync(join(root, f)), `missing file: ${f}`);
  }
});

test("API function wires up all public routes", () => {
  const src = read("functions/api/[[path]].js");
  for (const route of ["/api/projects", "/api/tools", "/api/board", "/api/events", "/api/contact", "/api/verify"]) {
    assert.ok(src.includes(route), `route missing from API: ${route}`);
  }
});

test("the password hash comes from the environment, not from source", () => {
  const api = read("functions/api/[[path]].js");
  assert.ok(api.includes("GROUP_PASS_SHA256"), "expected the hash to be read from the environment");
  assert.ok(!api.includes(REAL_PASS), "plain password must not appear in the API source");
  assert.ok(!api.includes(REAL_HASH), "the password hash must not be committed either");
  const app = read("assets/app.js");
  assert.ok(!app.includes(REAL_PASS), "plain password must not appear in the client bundle");
});

test("no secrets or personal paths are committed anywhere", () => {
  const skip = new Set(["node_modules", ".git", ".deploy", ".wrangler"]);
  const exts = /\.(js|mjs|cjs|json|html|css|md|txt|ya?ml|toml|svg)$/i;
  const files = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (exts.test(name)) files.push(p);
    }
  })(root);

  const bad = [];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    if (text.includes(REAL_PASS)) bad.push(`${f}: real password`);
    if (text.includes(REAL_HASH)) bad.push(`${f}: password hash`);
    if (text.includes(PERSONAL_PATH)) bad.push(`${f}: personal path`);
  }
  assert.deepEqual(bad, []);
});

test("lists are stacked (single column) on Projects, Board and Tools", () => {
  const css = read("assets/style.css");
  assert.match(css, /\.grid\s*\{[^}]*grid-template-columns:\s*1fr/, "projects grid not single-column");
  assert.match(css, /\.board-feed\s*\{[^}]*grid-template-columns:\s*1fr/, "board feed not single-column");
  assert.match(css, /\.tools-grid\s*\{[^}]*grid-template-columns:\s*1fr/, "tools grid not single-column");
});

test("pagination is configured (6 items per page)", () => {
  const js = read("assets/app.js");
  assert.match(js, /PER_PAGE:\s*6/);
  assert.match(js, /EVENTS_PER_PAGE:\s*6/);
  assert.match(js, /POSTS_PER_PAGE:\s*6/);
  assert.match(js, /TOOLS_PER_PAGE:\s*6/);
});

test("Tools is a routed sub-page, hidden from the main scroll", () => {
  const js = read("assets/app.js");
  const css = read("assets/style.css");
  assert.ok(js.includes('location.hash === "#tools"'), "tools route missing in app.js");
  assert.match(css, /body\.tools-open \.tools-view/, "tools view not toggled in CSS");
});
