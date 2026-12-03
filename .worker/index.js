/**
 * Full Stack — Team Projects API (Cloudflare Worker + Durable Object)
 *
 * Public:
 *   GET /api/projects        -> list of projects (JSON)
 * Member-only (X-Group-User / X-Group-Pass headers):
 *   POST   /api/verify              -> 200 when the credentials are correct
 *   POST   /api/projects            -> create
 *   PUT    /api/projects/:id        -> update
 *   DELETE /api/projects/:id        -> delete
 *
 * Storage: one Durable Object instance holds the list, so no KV or D1
 * namespace (and no extra API permission) is needed.
 * Secret: GROUP_PASS  (set with `wrangler secret put GROUP_PASS`)
 *         GROUP_USER default "Full Stack"
 */

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });

const unauthorized = () => json({ error: "unauthorized" }, 401);

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function authorized(request, env) {
  const user = request.headers.get("X-Group-User") || "";
  const pass = request.headers.get("X-Group-Pass") || "";
  const wantUser = env.GROUP_USER || "Full Stack";
  const wantHash = env.GROUP_PASS_SHA256 || "";
  if (user !== wantUser || !wantHash) return false;
  return (await sha256hex(pass)) === wantHash;
}

function clean(body) {
  const tags = Array.isArray(body.tags)
    ? body.tags
    : String(body.tags || "").split(",");
  return {
    id: String(body.id || crypto.randomUUID()),
    author: String(body.author || "").slice(0, 80),
    name: String(body.name || "").slice(0, 120),
    repo: String(body.repo || "").slice(0, 300),
    site: String(body.site || "").slice(0, 300),
    description: String(body.description || "").slice(0, 1000),
    date: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    tags: tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12),
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    const method = request.method;

    // Static site for every non-API path.
    if (!path.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    if (path === "/api/verify" && method === "POST") {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const user = body.user || request.headers.get("X-Group-User") || "";
      const pass = body.pass || request.headers.get("X-Group-Pass") || "";
      const storedHash = env.GROUP_PASS_SHA256 || "";
      const ok =
        user === (env.GROUP_USER || "Full Stack") &&
        storedHash.length > 0 &&
        (await sha256hex(pass)) === storedHash;
      return ok ? json({ ok: true }) : unauthorized();
    }

    // Forward the remaining API calls to the single storage object.
    const id = env.STORE.idFromName("global");
    const headers = new Headers(request.headers);
    headers.set("x-authed", (await authorized(request, env)) ? "1" : "0");
    const forward = new Request("https://store" + path, {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : request.body,
    });
    return env.STORE.get(id).fetch(forward);
  },
};

export class Store {
  constructor(state) {
    this.state = state;
  }

  async getList() {
    return (await this.state.storage.get("list")) || [];
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const authed = request.headers.get("x-authed") === "1";

    if (path === "/api/projects" && method === "GET") {
      return json(await this.getList());
    }

    if (!authed) return unauthorized();

    if (path === "/api/projects" && method === "POST") {
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const list = await this.getList();
      const item = clean(body);
      list.unshift(item);
      await this.state.storage.put("list", list);
      return json(item, 201);
    }

    const idMatch = path.match(/^\/api\/projects\/([^/]+)$/);
    if (idMatch) {
      const id = decodeURIComponent(idMatch[1]);
      const list = await this.getList();
      const idx = list.findIndex((p) => p.id === id);
      if (idx === -1) return json({ error: "not found" }, 404);

      if (method === "PUT") {
        let body = {};
        try { body = await request.json(); } catch (_) {}
        list[idx] = clean({ ...list[idx], ...body, id });
        await this.state.storage.put("list", list);
        return json(list[idx]);
      }
      if (method === "DELETE") {
        const [removed] = list.splice(idx, 1);
        await this.state.storage.put("list", list);
        return json(removed);
      }
    }

    return json({ error: "not found" }, 404);
  }
}
