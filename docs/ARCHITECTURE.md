# Architecture

## Overview

A small, dependency-free full-stack web app on **Cloudflare Pages**:

```
Browser (index.html + assets/app.js + assets/style.css)
        │  fetch("/api/...")
        ▼
Cloudflare Pages Function  (functions/api/[[path]].js)
        │  read/write
        ▼
Cloudflare KV namespace "PROJECTS_KV"
```

There is **no build step and no framework**. The front end is plain HTML, CSS
and JavaScript (ES modules), so it loads instantly and is easy to read.

## Front end

| File | Responsibility |
|------|----------------|
| `index.html` | Page structure: header/nav, the four content areas (Projects, Events, Board, Tools), the "Work with us" section, dialogs and `<template>`s. |
| `assets/style.css` | Design system (CSS variables), dark theme, responsive layout. |
| `assets/app.js` | Data loading, rendering, search, filters, pagination, sign-in, add/edit/delete, image compression, and the hash router for the Tools sub-page. |

### Views and routing

The main page is a single scroll with anchored sections (`#projects`, `#events`,
`#board`, `#work`, `#about`). **Tools** is a separate sub-page: navigating to
`#tools` adds `body.tools-open`, which hides the main sections and shows
`#toolsView`. A "Back to site" button (and any other nav link) leaves the
sub-page. This keeps the toolbox out of the main scroll while staying one click
away in the navigation.

### Pagination

Every list (Projects, Events, Board, Tools) is paginated at **6 items per page**
with `‹ 1 2 ›` controls. Lists are rendered **single-column** (items stacked,
one under another) on all viewports.

### Images

Photos are resized in the browser to at most 1280 px and re-encoded as JPEG
(`compressImage()` in `app.js`) before upload, so phone photos stay small. The
server also rejects images over ~3 MB of characters.

## Back end (Pages Function)

`functions/api/[[path]].js` is a **catch-all** route (`/api/*`). It inspects the
HTTP method and path and returns JSON. Writes require the group credentials in
the `X-Group-User` / `X-Group-Pass` headers; the password is compared against a
**SHA-256 hash** read from the `GROUP_PASS_SHA256` environment secret, so neither
the plain password nor the hash is committed to the repository. If the secret is
missing, all writes are refused.

### Storage model

| Key | Contents |
|-----|----------|
| `list` | projects (JSON array) |
| `tools` | tools (JSON array) |
| `board:index` | ordered array of board post ids |
| `board:<id>` | a single board post |
| `events:index` | ordered array of event ids |
| `events:<id>` | a single London event |
| `contact:index` | ordered array of inquiry ids |
| `contact:<id>` | a single inquiry |

Board, events and inquiries use one KV key per item (with an index) so they can
grow without hitting the KV value size limit. Projects and tools are a single
JSON value each; if they ever grow very large they can be migrated to the
per-item pattern.

## API reference

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/projects` | public | list projects |
| POST | `/api/verify` | body | check credentials |
| POST | `/api/projects` | headers | create project |
| PUT | `/api/projects/:id` | headers | update project |
| DELETE | `/api/projects/:id` | headers | delete project |
| GET | `/api/events` | public | list London events |
| GET | `/api/tools` | public | list tools |
| POST | `/api/tools` | headers | create tool |
| PUT | `/api/tools/:id` | headers | update tool |
| DELETE | `/api/tools/:id` | headers | delete tool |
| GET | `/api/board` | public | list board posts |
| POST | `/api/board` | headers | create board post |
| DELETE | `/api/board/:id` | headers | delete board post |
| POST | `/api/contact` | public | submit a project inquiry |
| GET | `/api/contact` | headers | list inquiries |
| DELETE | `/api/contact/:id` | headers | delete inquiry |

Auth headers: `X-Group-User`, `X-Group-Pass`.

## Automatic London events

A scheduled routine opens `https://luma.com/london`, collects upcoming tech
community events and pushes them into KV with
`node tools/push_events.mjs tools/events.json` (matching by URL to avoid
duplicates, dropping past events). The public page shows them under **Events**.

## Deployment

Hosting: Cloudflare Pages project `full-stack-projects`.

```bash
npx wrangler pages deploy . --project-name=full-stack-projects --branch=main
```

The KV namespace is bound to the Pages project as `PROJECTS_KV`
(its id is kept in the deployment environment, not in this repository).

The `.worker/` folder holds an older, unused standalone-Worker variant of the
API. It is kept for reference only and is ignored by the Pages deployment.
