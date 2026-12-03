/**
 * Full Stack — Team Projects + Board API (Cloudflare Pages Function).
 * Route: /api/*  (file: functions/api/[[path]].js)
 *
 * Projects (public read, member write):
 *   GET    /api/projects
 *   POST   /api/verify
 *   POST   /api/projects
 *   PUT    /api/projects/:id
 *   DELETE /api/projects/:id
 *
 * Board / wall (public read, member write) — posts with text, link, image:
 *   GET    /api/board
 *   POST   /api/board
 *   DELETE /api/board/:id
 *
 * Tools (public read, member write) — useful tools/sites with name, link, tags:
 *   GET    /api/tools
 *   POST   /api/tools
 *   PUT    /api/tools/:id
 *   DELETE /api/tools/:id
 *
 * Storage: KV namespace bound as PROJECTS_KV.
 */

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

// The group name is public; the password hash is a SECRET kept in the
// environment (Cloudflare variable GROUP_PASS_SHA256), never in this file.
// If the hash is missing, all writes are refused (fail closed).
const DEFAULT_GROUP_USER = "Full Stack";
const groupUser = (env) => env.GROUP_USER || DEFAULT_GROUP_USER;
const groupHash = (env) => env.GROUP_PASS_SHA256 || "";

const MAX_IMAGE_CHARS = 3_000_000; // ~2 MB binary after base64

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
const unauthorized = () => json({ error: "unauthorized" }, 401);

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function authorized(request, env) {
  const hash = groupHash(env);
  if (!hash) return false;
  const user = request.headers.get("X-Group-User") || "";
  const pass = request.headers.get("X-Group-Pass") || "";
  if (user !== groupUser(env)) return false;
  return (await sha256hex(pass)) === hash;
}

/* ---------------- projects ---------------- */
function cleanProject(body) {
  const tags = Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",");
  let image = String(body.image || "").trim();
  if (image && !image.startsWith("http") && !image.startsWith("data:image/")) image = "";
  if (image.length > MAX_IMAGE_CHARS) image = "";
  return {
    id: String(body.id || crypto.randomUUID()),
    author: String(body.author || "").slice(0, 80),
    name: String(body.name || "").slice(0, 120),
    repo: String(body.repo || "").slice(0, 300),
    site: String(body.site || "").slice(0, 300),
    description: String(body.description || "").slice(0, 1000),
    date: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    tags: tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12),
    image,
  };
}

async function readProjects(env) {
  const raw = await env.PROJECTS_KV.get("list");
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (_) { return []; }
}

/* ---------------- board ---------------- */
function cleanPost(body) {
  let image = String(body.image || "").trim();
  if (image && !image.startsWith("http") && !image.startsWith("data:image/")) image = "";
  if (image.length > MAX_IMAGE_CHARS) image = "";
  return {
    id: String(body.id || crypto.randomUUID()),
    author: String(body.author || "").slice(0, 80),
    text: String(body.text || "").slice(0, 2000),
    link: String(body.link || "").slice(0, 500),
    image,
    createdAt: new Date().toISOString(),
  };
}

async function readBoard(env) {
  const idxRaw = await env.PROJECTS_KV.get("board:index");
  let ids = [];
  try { ids = idxRaw ? JSON.parse(idxRaw) : []; } catch (_) { ids = []; }
  if (!ids.length) {
    // Fallback for data written before the index existed.
    const listed = await env.PROJECTS_KV.list({ prefix: "board:" });
    ids = listed.keys.map((k) => k.name).filter((n) => n !== "board:index").map((n) => n.slice(6));
  }
  const posts = [];
  for (const id of ids) {
    const raw = await env.PROJECTS_KV.get("board:" + id);
    if (!raw) continue;
    try { posts.push(JSON.parse(raw)); } catch (_) {}
  }
  posts.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return posts;
}

async function readBoardIndex(env) {
  const raw = await env.PROJECTS_KV.get("board:index");
  try { return raw ? JSON.parse(raw) : []; } catch (_) { return []; }
}

/* ---------------- events ---------------- */
async function readEvents(env) {
  const raw = await env.PROJECTS_KV.get("events:index");
  let ids = [];
  try { ids = raw ? JSON.parse(raw) : []; } catch (_) { ids = []; }
  const items = [];
  for (const id of ids) {
    const r = await env.PROJECTS_KV.get("events:" + id);
    if (!r) continue;
    try { items.push(JSON.parse(r)); } catch (_) {}
  }
  items.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  return items;
}

/* ---------------- tools ---------------- */
function cleanTool(body) {
  const tags = Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",");
  return {
    id: String(body.id || crypto.randomUUID()),
    name: String(body.name || "").slice(0, 120),
    url: String(body.url || "").slice(0, 500),
    description: String(body.description || "").slice(0, 1000),
    tags: tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12),
    author: String(body.author || "").slice(0, 80),
    date: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
  };
}

async function readTools(env) {
  const raw = await env.PROJECTS_KV.get("tools");
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (_) { return []; }
}

/* ---------------- contact / inquiries ---------------- */
function cleanInquiry(body) {
  return {
    id: String(body.id || crypto.randomUUID()),
    name: String(body.name || "").slice(0, 120),
    email: String(body.email || "").slice(0, 200),
    org: String(body.org || "").slice(0, 200),
    message: String(body.message || "").slice(0, 2000),
    createdAt: new Date().toISOString(),
  };
}

async function readInquiries(env) {
  const raw = await env.PROJECTS_KV.get("contact:index");
  let ids = [];
  try { ids = raw ? JSON.parse(raw) : []; } catch (_) { ids = []; }
  const items = [];
  for (const id of ids) {
    const r = await env.PROJECTS_KV.get("contact:" + id);
    if (!r) continue;
    try { items.push(JSON.parse(r)); } catch (_) {}
  }
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return items;
}

/* ---------------- handler ---------------- */
export async function onRequest(context) {
  const { request, env, params } = context;
  const method = request.method;

  if (!env.PROJECTS_KV) return json({ error: "storage not configured" }, 503);

  const rest = Array.isArray(params.path) ? params.path.join("/") : (params.path || "");
  const path = "/api/" + rest;

  if (path === "/api/verify" && method === "POST") {
    let body = {};
    try { body = await request.json(); } catch (_) {}
    const user = body.user || request.headers.get("X-Group-User") || "";
    const pass = body.pass || request.headers.get("X-Group-Pass") || "";
    const ok = !!groupHash(env) && user === groupUser(env) && (await sha256hex(pass)) === groupHash(env);
    return ok ? json({ ok: true }) : unauthorized();
  }

  /* ----- events: public read ----- */
  if (path === "/api/events" && method === "GET") {
    return json(await readEvents(env));
  }

  /* ----- tools: public read ----- */
  if (path === "/api/tools" && method === "GET") {
    return json(await readTools(env));
  }

  /* ----- contact: public write (inquiry form) ----- */
  if (path === "/api/contact" && method === "POST") {
    let body = {};
    try { body = await request.json(); } catch (_) {}
    const inq = cleanInquiry(body);
    if (!inq.name || !inq.email || !inq.message) {
      return json({ error: "missing fields" }, 400);
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(inq.email)) {
      return json({ error: "bad email" }, 400);
    }
    await env.PROJECTS_KV.put("contact:" + inq.id, JSON.stringify(inq));
    const cRaw = await env.PROJECTS_KV.get("contact:index");
    let cIds = [];
    try { cIds = cRaw ? JSON.parse(cRaw) : []; } catch (_) { cIds = []; }
    cIds.unshift(inq.id);
    await env.PROJECTS_KV.put("contact:index", JSON.stringify(cIds.slice(0, 500)));
    return json({ ok: true }, 201);
  }

  /* ----- board: public read ----- */
  if (path === "/api/board" && method === "GET") {
    return json(await readBoard(env));
  }

  /* ----- projects: public read ----- */
  if (path === "/api/projects" && method === "GET") {
    return json(await readProjects(env));
  }

  if (!(await authorized(request, env))) return unauthorized();

  /* ----- contact: member read / delete ----- */
  if (path === "/api/contact" && method === "GET") {
    return json(await readInquiries(env));
  }
  const cMatch = path.match(/^\/api\/contact\/([^/]+)$/);
  if (cMatch && method === "DELETE") {
    const id = decodeURIComponent(cMatch[1]);
    await env.PROJECTS_KV.delete("contact:" + id);
    const cRaw = await env.PROJECTS_KV.get("contact:index");
    let cIds = [];
    try { cIds = cRaw ? JSON.parse(cRaw) : []; } catch (_) { cIds = []; }
    await env.PROJECTS_KV.put("contact:index", JSON.stringify(cIds.filter((x) => x !== id)));
    return json({ ok: true });
  }

  /* ----- projects: write ----- */
  if (path === "/api/projects" && method === "POST") {
    let body = {};
    try { body = await request.json(); } catch (_) {}
    const list = await readProjects(env);
    const item = cleanProject(body);
    list.unshift(item);
    await env.PROJECTS_KV.put("list", JSON.stringify(list));
    return json(item, 201);
  }

  const pMatch = path.match(/^\/api\/projects\/([^/]+)$/);
  if (pMatch) {
    const id = decodeURIComponent(pMatch[1]);
    const list = await readProjects(env);
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return json({ error: "not found" }, 404);
    if (method === "PUT") {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      list[idx] = cleanProject({ ...list[idx], ...body, id });
      await env.PROJECTS_KV.put("list", JSON.stringify(list));
      return json(list[idx]);
    }
    if (method === "DELETE") {
      const [removed] = list.splice(idx, 1);
      await env.PROJECTS_KV.put("list", JSON.stringify(list));
      return json(removed);
    }
  }

  /* ----- board: write ----- */
  if (path === "/api/board" && method === "POST") {
    let body = {};
    try { body = await request.json(); } catch (_) {}
    const post = cleanPost(body);
    if (!post.text && !post.link && !post.image) {
      return json({ error: "empty post" }, 400);
    }
    await env.PROJECTS_KV.put("board:" + post.id, JSON.stringify(post));
    const ids = await readBoardIndex(env);
    ids.unshift(post.id);
    await env.PROJECTS_KV.put("board:index", JSON.stringify(ids.slice(0, 500)));
    return json(post, 201);
  }

  const bMatch = path.match(/^\/api\/board\/([^/]+)$/);
  if (bMatch && method === "DELETE") {
    const id = decodeURIComponent(bMatch[1]);
    await env.PROJECTS_KV.delete("board:" + id);
    const ids = await readBoardIndex(env);
    await env.PROJECTS_KV.put("board:index", JSON.stringify(ids.filter((x) => x !== id)));
    return json({ ok: true });
  }

  /* ----- tools: write ----- */
  if (path === "/api/tools" && method === "POST") {
    let body = {};
    try { body = await request.json(); } catch (_) {}
    const tool = cleanTool(body);
    if (!tool.name || !tool.url) return json({ error: "missing fields" }, 400);
    const list = await readTools(env);
    list.unshift(tool);
    await env.PROJECTS_KV.put("tools", JSON.stringify(list));
    return json(tool, 201);
  }

  const tMatch = path.match(/^\/api\/tools\/([^/]+)$/);
  if (tMatch) {
    const id = decodeURIComponent(tMatch[1]);
    const list = await readTools(env);
    const idx = list.findIndex((t) => t.id === id);
    if (idx === -1) return json({ error: "not found" }, 404);
    if (method === "PUT") {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      list[idx] = cleanTool({ ...list[idx], ...body, id });
      await env.PROJECTS_KV.put("tools", JSON.stringify(list));
      return json(list[idx]);
    }
    if (method === "DELETE") {
      const [removed] = list.splice(idx, 1);
      await env.PROJECTS_KV.put("tools", JSON.stringify(list));
      return json(removed);
    }
  }

  return json({ error: "not found" }, 404);
}
