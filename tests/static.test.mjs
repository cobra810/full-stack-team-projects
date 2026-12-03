/**
 * Static / structural checks for the front-end and configuration.
 * These guard the things that are easy to break by accident: missing sections,
 * missing assets, the single-column ("stacked") layouts and the page size.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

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

test("the password is never stored in plain text anywhere in the shipped code", () => {
  const api = read("functions/api/[[path]].js");
  assert.ok(api.includes("GROUP_PASS_SHA256"), "expected a SHA-256 hash constant");
  assert.ok(!api.includes('"***REMOVED***"'), "plain password must not appear in the API source");
  // The client bundle is public, so it must not carry the password either.
  const app = read("assets/app.js");
  assert.ok(!app.includes('"***REMOVED***"'), "plain password must not appear in the client bundle");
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
