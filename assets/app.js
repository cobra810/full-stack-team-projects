/*
 * Full Stack — Team Projects
 * Works in two modes:
 *   1. Backend mode   : a Cloudflare Worker at /api serves the shared, live list.
 *   2. Static mode    : no backend. The seed file data/projects.json is shown;
 *                       member edits are kept in this browser (localStorage)
 *                       and can be exported / imported as JSON.
 * The page auto-detects the mode on load.
 */
const CONFIG = {
  // Credentials are never stored in the client. Sign-in always goes through
  // the server (POST /api/verify), which checks the password hash itself.
  SEED: "data/projects.json",
  API: "/api",
  LS_DATA: "fs_projects_v1",
  LS_AUTH: "fs_auth_v1",
  PER_PAGE: 6,
  EVENTS_PER_PAGE: 6,
  POSTS_PER_PAGE: 6,
  TOOLS_PER_PAGE: 6,
};

const state = {
  backend: false,
  auth: false,
  projects: [],
  posts: [],
  events: [],
  inquiries: [],
  tools: [],
  editing: null,
  editingTool: null,
  filterTag: "",
  query: "",
  page: 1,
  eventPage: 1,
  postPage: 1,
  toolPage: 1,
  toolQuery: "",
  toolFilterTag: "",
};

const $ = (id) => document.getElementById(id);
const el = (sel) => document.querySelector(sel);

/* ---------------- data layer ---------------- */
async function loadProjects() {
  if (state.backend) {
    const r = await fetch(`${CONFIG.API}/projects`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error("load failed");
    return await r.json();
  }
  const local = localStorage.getItem(CONFIG.LS_DATA);
  if (local) { try { return JSON.parse(local); } catch (_) {} }
  try {
    const r = await fetch(CONFIG.SEED, { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch (_) {}
  return [];
}

function saveLocal(list) {
  localStorage.setItem(CONFIG.LS_DATA, JSON.stringify(list));
}

async function detectBackend() {
  try {
    const r = await fetch(`${CONFIG.API}/projects`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const ct = r.headers.get("content-type") || "";
    if (r.ok && ct.includes("application/json")) { state.backend = true; return; }
  } catch (_) {}
  state.backend = false;
}

/* ---------------- auth ---------------- */
async function verifyCredentials(user, pass) {
  // Sign-in is server-side only; the password never exists in the browser.
  if (!state.backend) return false;
  const r = await fetch(`${CONFIG.API}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user, pass }),
  });
  return r.ok;
}

function restoreAuth() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CONFIG.LS_AUTH) || "null");
    if (saved && saved.user) { state.auth = true; setSessionUI(saved.user); }
  } catch (_) {}
}

function setSessionUI(user) {
  document.body.classList.toggle("editing", state.auth);
  $("sessionBar").classList.toggle("hidden", !state.auth);
  $("addBtn").classList.toggle("hidden", !state.auth);
  $("addToolBtn").classList.toggle("hidden", !state.auth);
  $("postBtn").classList.toggle("hidden", !(state.auth && state.backend));
  $("loginBtn").classList.toggle("hidden", state.auth);
  if (user) $("sessionUser").textContent = user;
  refreshInquiries();
}

/* ---------------- auth header for writes ---------------- */
function authHeader() {
  const saved = JSON.parse(sessionStorage.getItem(CONFIG.LS_AUTH) || "{}");
  return { "X-Group-User": saved.user || "", "X-Group-Pass": saved.pass || "" };
}

/* ---------------- rendering ---------------- */
function allTags() {
  const set = new Set();
  state.projects.forEach((p) => (p.tags || []).forEach((t) => set.add(t)));
  return [...set].sort((a, b) => a.localeCompare(b));
}

function visibleProjects() {
  const q = state.query.toLowerCase();
  return state.projects.filter((p) => {
    const hitQ = !q || [p.name, p.author, (p.tags || []).join(" "), p.description]
      .join(" ").toLowerCase().includes(q);
    const hitTag = !state.filterTag || (p.tags || []).includes(state.filterTag);
    return hitQ && hitTag;
  });
}

function render() {
  const grid = $("grid");
  grid.innerHTML = "";
  const items = visibleProjects();
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / CONFIG.PER_PAGE));
  if (state.page > pages) state.page = pages;
  if (state.page < 1) state.page = 1;
  const start = (state.page - 1) * CONFIG.PER_PAGE;
  const slice = items.slice(start, start + CONFIG.PER_PAGE);
  const tpl = $("cardTpl");

  $("count").textContent =
    total === 0 ? "" : `${total} project${total === 1 ? "" : "s"}` + (pages > 1 ? ` · page ${state.page} / ${pages}` : "");

  slice.forEach((p) => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const img = node.querySelector(".card-image");
    if (p.image) img.src = p.image; else img.remove();
    node.querySelector(".card-title").textContent = p.name || "Untitled";
    node.querySelector(".card-date").textContent = p.date || "";
    node.querySelector(".card-author").textContent = p.author ? `by ${p.author}` : "";

    const desc = node.querySelector(".card-desc");
    if (p.description) desc.textContent = p.description; else desc.remove();

    const tags = node.querySelector(".card-tags");
    (p.tags || []).forEach((t) => {
      const c = document.createElement("span");
      c.className = "chip"; c.textContent = t;
      tags.appendChild(c);
    });
    if (!(p.tags || []).length) tags.remove();

    const links = node.querySelector(".card-links");
    if (p.repo) links.appendChild(mkLink(p.repo, "GitHub repository"));
    if (p.site) links.appendChild(mkLink(p.site, "Live site"));
    if (!links.children.length) links.remove();

    node.querySelector("[data-edit]").addEventListener("click", () => openEdit(p));
    grid.appendChild(node);
  });

  $("empty").classList.toggle("hidden", total > 0);
  renderPager(pages);

  const tagBox = $("tags");
  tagBox.innerHTML = "";
  allTags().forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tag" + (state.filterTag === t ? " active" : "");
    b.textContent = t;
    b.addEventListener("click", () => {
      state.filterTag = state.filterTag === t ? "" : t;
      state.page = 1;
      render();
    });
    tagBox.appendChild(b);
  });
}

function renderPager(pages) {
  renderPagerIn($("pager"), pages, state.page, (p) => {
    state.page = p;
    render();
    $("projects").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderPagerIn(box, pages, current, onGo) {
  box.innerHTML = "";
  if (pages <= 1) return;
  const mk = (label, page, disabled, active) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "page-btn" + (active ? " active" : "");
    b.textContent = label;
    b.disabled = !!disabled;
    b.addEventListener("click", () => onGo(page));
    return b;
  };
  box.appendChild(mk("‹", current - 1, current <= 1, false));
  for (let i = 1; i <= pages; i++) box.appendChild(mk(String(i), i, false, i === current));
  box.appendChild(mk("›", current + 1, current >= pages, false));
}

function mkLink(href, label) {
  const a = document.createElement("a");
  a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = label;
  return a;
}

/* ---------------- edit ---------------- */
function openEdit(project) {
  state.editing = project || null;
  $("editTitle").textContent = project ? "Edit project" : "Add project";
  $("deleteBtn").hidden = !project;
  $("f_author").value = project?.author || "";
  $("f_name").value = project?.name || "";
  $("f_repo").value = project?.repo || "";
  $("f_site").value = project?.site || "";
  $("f_tags").value = (project?.tags || []).join(", ");
  $("f_date").value = project?.date || new Date().toISOString().slice(0, 10);
  $("f_desc").value = project?.description || "";
  $("f_image").value = "";
  $("editError").classList.add("hidden");
  $("editDialog").showModal();
}

function readForm() {
  return {
    author: $("f_author").value.trim(),
    name: $("f_name").value.trim(),
    repo: $("f_repo").value.trim(),
    site: $("f_site").value.trim(),
    tags: $("f_tags").value.split(",").map((s) => s.trim()).filter(Boolean),
    date: $("f_date").value,
    description: $("f_desc").value.trim(),
  };
}

async function saveProject(e) {
  e.preventDefault();
  const data = readForm();
  const file = $("f_image").files[0];
  if (file) { try { data.image = await compressImage(file); } catch (_) {} }
  else data.image = state.editing ? (state.editing.image || "") : "";
  try {
    if (state.backend) {
      const url = state.editing ? `${CONFIG.API}/projects/${state.editing.id}` : `${CONFIG.API}/projects`;
      const r = await fetch(url, {
        method: state.editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(data),
      });
      if (!r.ok) throw new Error("save failed");
      state.projects = await loadProjects();
    } else {
      if (state.editing) {
        const i = state.projects.findIndex((p) => p.id === state.editing.id);
        state.projects[i] = { ...state.editing, ...data };
      } else {
        state.projects.unshift({ id: crypto.randomUUID(), ...data });
      }
      saveLocal(state.projects);
    }
    $("editDialog").close();
    render();
  } catch (err) {
    $("editError").textContent = "Could not save. Please try again.";
    $("editError").classList.remove("hidden");
  }
}

async function deleteProject() {
  if (!state.editing) return;
  if (!confirm(`Delete "${state.editing.name}"?`)) return;
  try {
    if (state.backend) {
      const r = await fetch(`${CONFIG.API}/projects/${state.editing.id}`, {
        method: "DELETE", headers: authHeader(),
      });
      if (!r.ok) throw new Error("delete failed");
      state.projects = await loadProjects();
    } else {
      state.projects = state.projects.filter((p) => p.id !== state.editing.id);
      saveLocal(state.projects);
    }
    $("editDialog").close();
    render();
  } catch (_) {
    $("editError").textContent = "Could not delete. Please try again.";
    $("editError").classList.remove("hidden");
  }
}

/* ---------------- contact / inquiries ---------------- */
async function loadInquiries() {
  if (!state.auth) return [];
  try {
    const r = await fetch(`${CONFIG.API}/contact`, { headers: { Accept: "application/json", ...authHeader() }, cache: "no-store" });
    if (!r.ok) return [];
    return await r.json();
  } catch (_) { return []; }
}

function renderInquiries() {
  const list = $("inquiriesList");
  if (!list) return;
  list.innerHTML = "";
  const tpl = $("inquiryTpl");
  state.inquiries.forEach((q) => {
    const n = tpl.content.firstElementChild.cloneNode(true);
    n.querySelector(".inq-name").textContent = q.name || "Unknown";
    n.querySelector(".inq-date").textContent = (q.createdAt || "").slice(0, 10);
    n.querySelector(".inq-contact").textContent = [q.email, q.org].filter(Boolean).join(" · ");
    n.querySelector(".inq-message").textContent = q.message || "";
    n.querySelector("[data-del]").addEventListener("click", () => deleteInquiry(q));
    list.appendChild(n);
  });
  $("inqCount").textContent = state.inquiries.length ? `(${state.inquiries.length})` : "";
}

async function refreshInquiries() {
  if (!state.auth) { $("inquiriesWrap").classList.add("hidden"); return; }
  state.inquiries = await loadInquiries();
  renderInquiries();
  $("inquiriesWrap").classList.remove("hidden");
}

async function submitContact(e) {
  e.preventDefault();
  const msg = $("contactMsg");
  const body = {
    name: $("c_name").value.trim(),
    email: $("c_email").value.trim(),
    org: $("c_org").value.trim(),
    message: $("c_message").value.trim(),
  };
  try {
    const r = await fetch(`${CONFIG.API}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error("send failed");
    msg.textContent = "Thank you — your request has been sent. We will get back to you shortly.";
    msg.classList.remove("hidden");
    $("contactForm").reset();
    if (state.auth) { state.inquiries = await loadInquiries(); renderInquiries(); }
  } catch (_) {
    msg.textContent = "Sorry, sending failed. Please try again.";
    msg.classList.remove("hidden");
  }
}

async function deleteInquiry(q) {
  if (!confirm("Delete this inquiry?")) return;
  try {
    await fetch(`${CONFIG.API}/contact/${q.id}`, { method: "DELETE", headers: authHeader() });
    state.inquiries = await loadInquiries();
    renderInquiries();
  } catch (_) {}
}

/* ---------------- events ---------------- */
async function loadEvents() {
  try {
    const r = await fetch(`${CONFIG.API}/events`, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!r.ok) return [];
    return await r.json();
  } catch (_) { return []; }
}

function renderEvents() {
  const list = $("eventsList");
  list.innerHTML = "";
  const tpl = $("eventTpl");
  const total = state.events.length;
  const pages = Math.max(1, Math.ceil(total / CONFIG.EVENTS_PER_PAGE));
  if (state.eventPage > pages) state.eventPage = pages;
  const start = (state.eventPage - 1) * CONFIG.EVENTS_PER_PAGE;
  state.events.slice(start, start + CONFIG.EVENTS_PER_PAGE).forEach((e) => {
    const n = tpl.content.firstElementChild.cloneNode(true);
    const d = e.date ? new Date(e.date) : null;
    if (d && !isNaN(d)) {
      n.querySelector(".event-date .d").textContent = String(d.getDate()).padStart(2, "0");
      n.querySelector(".event-date .m").textContent = d.toLocaleString("en-GB", { month: "short" });
    } else {
      n.querySelector(".event-date").remove();
    }
    n.querySelector(".event-title").textContent = e.title || "Event";
    n.querySelector(".event-meta").textContent = [e.time, e.venue].filter(Boolean).join(" · ");
    const cats = n.querySelector(".event-cats");
    (e.categories || []).forEach((c) => {
      const s = document.createElement("span");
      s.className = "chip";
      s.textContent = c;
      cats.appendChild(s);
    });
    if (!(e.categories || []).length) cats.remove();
    const l = n.querySelector(".event-link");
    if (e.url) l.href = e.url; else l.remove();
    list.appendChild(n);
  });
  $("eventsEmpty").classList.toggle("hidden", total > 0);
  renderPagerIn($("eventsPager"), pages, state.eventPage, (p) => {
    state.eventPage = p;
    renderEvents();
    $("events").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

/* ---------------- tools ---------------- */
async function loadTools() {
  if (!state.backend) return [];
  try {
    const r = await fetch(`${CONFIG.API}/tools`, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!r.ok) return [];
    return await r.json();
  } catch (_) { return []; }
}

function allToolTags() {
  const set = new Set();
  state.tools.forEach((t) => (t.tags || []).forEach((x) => set.add(x)));
  return [...set].sort((a, b) => a.localeCompare(b));
}

function visibleTools() {
  const q = state.toolQuery.toLowerCase();
  return state.tools.filter((t) => {
    const hitQ = !q || [t.name, (t.tags || []).join(" "), t.description]
      .join(" ").toLowerCase().includes(q);
    const hitTag = !state.toolFilterTag || (t.tags || []).includes(state.toolFilterTag);
    return hitQ && hitTag;
  });
}

function renderTools() {
  const grid = $("toolsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const tpl = $("toolTpl");
  const items = visibleTools();
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / CONFIG.TOOLS_PER_PAGE));
  if (state.toolPage > pages) state.toolPage = pages;
  if (state.toolPage < 1) state.toolPage = 1;
  const start = (state.toolPage - 1) * CONFIG.TOOLS_PER_PAGE;
  $("toolCount").textContent =
    total === 0 ? "" : `${total} tool${total === 1 ? "" : "s"}` + (pages > 1 ? ` · page ${state.toolPage} / ${pages}` : "");

  items.slice(start, start + CONFIG.TOOLS_PER_PAGE).forEach((t) => {
    const n = tpl.content.firstElementChild.cloneNode(true);
    n.querySelector(".tool-badge").textContent = (t.name || "?").trim().charAt(0).toUpperCase();
    const name = n.querySelector(".tool-name");
    name.textContent = t.name || "Untitled";
    if (t.url) name.addEventListener("click", () => window.open(t.url, "_blank", "noopener"));
    n.querySelector(".tool-date").textContent = t.date || "";
    const desc = n.querySelector(".tool-desc");
    if (t.description) desc.textContent = t.description; else desc.remove();
    const cats = n.querySelector(".tool-cats");
    (t.tags || []).forEach((c) => {
      const s = document.createElement("span");
      s.className = "chip"; s.textContent = c;
      cats.appendChild(s);
    });
    if (!(t.tags || []).length) cats.remove();
    const link = n.querySelector(".tool-link");
    if (t.url) link.href = t.url; else link.remove();
    n.querySelector(".tool-author").textContent = t.author ? `added by ${t.author}` : "";
    n.querySelector("[data-edit]").addEventListener("click", () => openTool(t));
    grid.appendChild(n);
  });

  $("toolsEmpty").classList.toggle("hidden", total > 0);
  renderPagerIn($("toolsPager"), pages, state.toolPage, (p) => {
    state.toolPage = p;
    renderTools();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const tagBox = $("toolTags");
  tagBox.innerHTML = "";
  allToolTags().forEach((tg) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tag" + (state.toolFilterTag === tg ? " active" : "");
    b.textContent = tg;
    b.addEventListener("click", () => {
      state.toolFilterTag = state.toolFilterTag === tg ? "" : tg;
      state.toolPage = 1;
      renderTools();
    });
    tagBox.appendChild(b);
  });
}

function openTool(tool) {
  state.editingTool = tool || null;
  $("toolTitle").textContent = tool ? "Edit tool" : "Add tool";
  $("deleteToolBtn").hidden = !tool;
  $("t_name").value = tool?.name || "";
  $("t_url").value = tool?.url || "";
  $("t_tags").value = (tool?.tags || []).join(", ");
  $("t_desc").value = tool?.description || "";
  const saved = JSON.parse(sessionStorage.getItem(CONFIG.LS_AUTH) || "{}");
  $("t_author").value = tool?.author || saved.user || "";
  $("toolError").classList.add("hidden");
  $("toolDialog").showModal();
}

async function saveTool(e) {
  e.preventDefault();
  const data = {
    name: $("t_name").value.trim(),
    url: $("t_url").value.trim(),
    tags: $("t_tags").value.split(",").map((s) => s.trim()).filter(Boolean),
    description: $("t_desc").value.trim(),
    author: $("t_author").value.trim(),
    date: state.editingTool?.date || new Date().toISOString().slice(0, 10),
  };
  if (!data.name || !data.url) {
    $("toolError").textContent = "Name and link are required.";
    $("toolError").classList.remove("hidden");
    return;
  }
  try {
    const url = state.editingTool ? `${CONFIG.API}/tools/${state.editingTool.id}` : `${CONFIG.API}/tools`;
    const r = await fetch(url, {
      method: state.editingTool ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error("save failed");
    state.tools = await loadTools();
    $("toolDialog").close();
    renderTools();
  } catch (_) {
    $("toolError").textContent = "Could not save. Please try again.";
    $("toolError").classList.remove("hidden");
  }
}

async function deleteTool() {
  if (!state.editingTool) return;
  if (!confirm(`Delete "${state.editingTool.name}"?`)) return;
  try {
    await fetch(`${CONFIG.API}/tools/${state.editingTool.id}`, { method: "DELETE", headers: authHeader() });
    state.tools = await loadTools();
    $("toolDialog").close();
    renderTools();
  } catch (_) {}
}

/* ---------------- routing (Tools subpage) ---------------- */
function handleRoute() {
  const isTools = location.hash === "#tools";
  document.body.classList.toggle("tools-open", isTools);
  if (isTools) {
    renderTools();
    window.scrollTo({ top: 0 });
  }
}

/* ---------------- board ---------------- */
async function loadPosts() {
  if (!state.backend) return [];
  try {
    const r = await fetch(`${CONFIG.API}/board`, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!r.ok) return [];
    return await r.json();
  } catch (_) { return []; }
}

function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function loadImg(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

async function compressImage(file, maxW = 1280, q = 0.82) {
  const data = await fileToDataURL(file);
  const img = await loadImg(data);
  const s = Math.min(1, maxW / img.width);
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}

function renderPosts() {
  const feed = $("boardFeed");
  feed.innerHTML = "";
  const tpl = $("postTpl");
  const total = state.posts.length;
  const pages = Math.max(1, Math.ceil(total / CONFIG.POSTS_PER_PAGE));
  if (state.postPage > pages) state.postPage = pages;
  const start = (state.postPage - 1) * CONFIG.POSTS_PER_PAGE;
  state.posts.slice(start, start + CONFIG.POSTS_PER_PAGE).forEach((p) => {
    const n = tpl.content.firstElementChild.cloneNode(true);
    n.querySelector(".post-author").textContent = p.author || "Member";
    n.querySelector(".post-date").textContent = (p.createdAt || "").slice(0, 10);

    const t = n.querySelector(".post-text");
    if (p.text) t.textContent = p.text; else t.remove();

    const il = n.querySelector(".post-image-link");
    if (p.image) { n.querySelector(".post-image").src = p.image; il.href = p.image; }
    else il.remove();

    const l = n.querySelector(".post-link");
    if (p.link) { l.href = p.link; l.textContent = p.link; } else l.remove();

    n.querySelector("[data-del]").addEventListener("click", () => deletePost(p));
    feed.appendChild(n);
  });
  $("boardEmpty").classList.toggle("hidden", total > 0);
  renderPagerIn($("postsPager"), pages, state.postPage, (p) => {
    state.postPage = p;
    renderPosts();
    $("board").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function openPost() {
  $("p_text").value = "";
  $("p_link").value = "";
  $("p_image").value = "";
  $("postError").classList.add("hidden");
  $("postDialog").showModal();
}

async function submitPost(e) {
  e.preventDefault();
  const text = $("p_text").value.trim();
  const link = $("p_link").value.trim();
  const file = $("p_image").files[0];
  if (!text && !link && !file) {
    $("postError").textContent = "Write a message, add a link or a photo.";
    $("postError").classList.remove("hidden");
    return;
  }
  let image = "";
  try { if (file) image = await compressImage(file); } catch (_) {}
  const saved = JSON.parse(sessionStorage.getItem(CONFIG.LS_AUTH) || "{}");
  try {
    const r = await fetch(`${CONFIG.API}/board`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ author: saved.user || "Member", text, link, image }),
    });
    if (!r.ok) throw new Error("post failed");
    state.posts = await loadPosts();
    state.postPage = 1;
    $("postDialog").close();
    renderPosts();
  } catch (_) {
    $("postError").textContent = "Could not post. Please try again.";
    $("postError").classList.remove("hidden");
  }
}

async function deletePost(p) {
  if (!confirm("Delete this post?")) return;
  try {
    await fetch(`${CONFIG.API}/board/${p.id}`, { method: "DELETE", headers: authHeader() });
    state.posts = await loadPosts();
    renderPosts();
  } catch (_) {}
}

/* ---------------- init ---------------- */
async function init() {
  $("year").textContent = new Date().getFullYear();

  $("loginBtn").addEventListener("click", () => {
    $("loginError").classList.add("hidden");
    $("loginDialog").showModal();
  });
  $("addBtn").addEventListener("click", () => openEdit(null));
  $("addToolBtn").addEventListener("click", () => openTool(null));
  $("logoutBtn").addEventListener("click", () => {
    state.auth = false;
    sessionStorage.removeItem(CONFIG.LS_AUTH);
    setSessionUI();
  });
  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", (ev) => ev.target.closest("dialog").close()));

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = $("loginUser").value.trim();
    const pass = $("loginPass").value;
    const ok = await verifyCredentials(user, pass);
    if (!ok) {
      $("loginError").textContent = "Wrong name or password.";
      $("loginError").classList.remove("hidden");
      return;
    }
    state.auth = true;
    sessionStorage.setItem(CONFIG.LS_AUTH, JSON.stringify({ user, pass }));
    $("loginDialog").close();
    setSessionUI(user);
  });

  $("editForm").addEventListener("submit", saveProject);
  $("deleteBtn").addEventListener("click", deleteProject);
  $("search").addEventListener("input", (e) => { state.query = e.target.value; state.page = 1; render(); });
  $("postBtn").addEventListener("click", openPost);
  $("postForm").addEventListener("submit", submitPost);
  $("contactForm").addEventListener("submit", submitContact);
  $("toolForm").addEventListener("submit", saveTool);
  $("deleteToolBtn").addEventListener("click", deleteTool);
  $("toolSearch").addEventListener("input", (e) => { state.toolQuery = e.target.value; state.toolPage = 1; renderTools(); });
  window.addEventListener("hashchange", handleRoute);

  await detectBackend();
  try { state.projects = await loadProjects(); } catch (_) { state.projects = []; }
  state.posts = await loadPosts();
  state.events = await loadEvents();
  state.tools = await loadTools();
  restoreAuth();
  setSessionUI();
  render();
  renderPosts();
  renderEvents();
  renderTools();
  handleRoute();

  $("storageNote").textContent = state.backend
    ? "Storage: live shared backend — every change is visible to all visitors."
    : "Storage: static demo mode — changes are kept in this browser only. Connect the backend (see README) for shared, live data.";
}

init();
