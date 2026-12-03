# Full Stack — Team Projects

A small, dependency-free web app for a developer group: a shared **portfolio of
projects**, an automatic feed of **London tech events**, a community **board**,
a **toolbox** of useful tools, and a **"Work with us"** contact section.

- **Live site:** https://full-stack-projects-e4m.pages.dev
- **Group sign-in:** `Full Stack` — the password is a secret kept as a hash in the server environment and is **not** published in this repository.

> 🇵🇱 **Polish version:** see [`README.pl.md`](README.pl.md).

---

> ## 🤖 Vibe-coding experiment — built 100% by an AI agent
>
> **No code in this repository was written by a human.** Every line — HTML, CSS,
> JavaScript, the serverless API, the tests and the documentation — was written
> and deployed by an autonomous AI agent:
>
> - **Agent:** OpenBot teammate `CEO` (running locally on the human's computer)
> - **Model:** `deepseek/deepseek-v4.1-flash` via OpenRouter
> - **Harness:** the `pi` coding-agent harness (shell, files, browser, deploy)
>
> The human set the goal, made the product and content decisions, provided
> access, and reviewed the result. Everything else is the AI's work.
>
> This repository is kept as a **real experiment** in *vibe coding* — building
> software by describing intent in plain language and letting an AI produce the
> code. Full details, and an honest account of the mistakes found and fixed along
> the way: **[docs/AI-DISCLOSURE.md](docs/AI-DISCLOSURE.md)**.

---

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features) — what the app does
- [Tech stack](#tech-stack)
- [Security](#security) — how it is protected
- [Project structure](#project-structure)
- [Getting started](#getting-started) — run and deploy it yourself
- [API](#api) — endpoints and auth
- [How it was built (AI / vibe coding)](#how-it-was-built-ai--vibe-coding)
- [Testing](#testing) — 19 automated tests
- [Documentation](#documentation) — architecture, testing, timeline & cost
- [License](#license)

---

## Screenshots

| Home / Projects | Events (auto) |
|---|---|
| ![Home](screenshots/01-home.png) | ![Events](screenshots/02-events.png) |

| Board | Work with us |
|---|---|
| ![Board](screenshots/03-board.png) | ![Work with us](screenshots/04-work-with-us.png) |

| Tools (sub-page) |
|---|
| ![Tools](screenshots/05-tools.png) |

---

## Features

- **Projects** — a shared list. Each entry has an author, a GitHub repository, a
  live site, tags, a date and an optional preview image (resized in the browser).
- **Events (automatic)** — upcoming London events (AI, startups, tech, coding,
  IT, cybersecurity, crypto) refreshed by a scheduled routine.
- **Board** — a community wall for news, links and photos; members post, everyone
  reads.
- **Tools** — a separate sub-page (opened from the navigation) with useful tools
  and sites, search and category filters.
- **Work with us** — a services pitch and a project inquiry form; inquiries are
  visible to signed-in members only.
- **Sign-in** — one group password, verified on the server against a SHA-256
  hash kept in a **server environment secret** (never in the code or the repo).
- **Shared data** — everything is stored server-side in Cloudflare KV, so it is
  the same for every visitor and persists across devices and refreshes.
- **Pagination** — every list shows **6 items per page**, stacked one under
  another.

## Tech stack

- **Front end:** plain HTML, CSS and JavaScript (ES modules) — no framework, no
  build step.
- **Back end:** a Cloudflare **Pages Function** (`/api/*`).
- **Storage:** Cloudflare **KV** namespace.
- **Hosting:** Cloudflare **Pages**.
- **Tests:** Node.js built-in test runner (`node --test`).

## Security

Security was treated as a **first-class requirement from the start**, not an
afterthought:

- **Server-side authentication.** The group password never reaches a third party
  or the browser; the server compares a **SHA-256 hash**.
- **The hash is a server secret** (`GROUP_PASS_SHA256`), never in the code. If it
  is missing, the API **fails closed** (all writes are refused).
- **No credentials in the repository.** Automated tests fail if a password, hash
  or personal path is ever committed.
- **Writes are protected.** Every create/update/delete needs valid credentials;
  public visitors can only read.
- **Only public files are deployed.** Tests and documentation are never served
  from the live site.
- **Input validation and limits.** E-mail is validated, text fields are length
  limited, and images are size-capped and compressed in the browser.
- **Validated markup.** W3C HTML (0 messages) and CSS (0 errors).
- **HTTPS everywhere**, and secrets live in a vault outside the code.

## Project structure

```
.
├── index.html                     page structure
├── assets/
│   ├── style.css                  design + responsive layout
│   ├── app.js                     data, UI, auth, pagination, tools router
│   └── favicon.svg
├── functions/api/[[path]].js      Cloudflare Pages Function (the API)
├── data/projects.json             empty seed (used only if there is no backend)
├── tools/
│   ├── push_events.mjs            pushes London events into KV
│   └── events.json                event source data
├── tests/
│   ├── api.test.mjs               19 API + structural tests
│   └── static.test.mjs
├── docs/
│   ├── ARCHITECTURE.md
│   ├── TESTING.md
│   └── AI-DISCLOSURE.md
├── screenshots/                   images used in this README
├── CHANGELOG.md
└── LICENSE
```

## Getting started

Requires **Node.js 20+**. There are no dependencies to install.

```bash
# Run the tests
npm test

# Preview locally with the Cloudflare Pages runtime (Wrangler)
npm start

# Deploy to Cloudflare Pages
npm run deploy
```

The KV namespace is bound to the Pages project as `PROJECTS_KV`.

## API

All write endpoints require the headers `X-Group-User` and `X-Group-Pass`.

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
| POST | `/api/contact` | public | submit an inquiry |
| GET | `/api/contact` | headers | list inquiries |
| DELETE | `/api/contact/:id` | headers | delete inquiry |

## How it was built (AI / vibe coding)

This whole project is an **AI experiment**: an autonomous agent wrote and
shipped it from a series of plain-language instructions. See the
[AI disclosure](docs/AI-DISCLOSURE.md) for the model, the tools and the exact
split between human direction and AI execution.

## Testing

```bash
npm test
```

19 tests cover the API (auth, CRUD, validation, edge cases) and the page
structure (sections, assets, single-column layouts, pagination, and a check that
no secret or personal path is ever committed). The suite runs
anywhere Node.js is available, so it can also be wired to a CI service. See
[`docs/TESTING.md`](docs/TESTING.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — how the app fits together.
- [Testing](docs/TESTING.md) — what is tested and how to run it.
- [AI disclosure](docs/AI-DISCLOSURE.md) — which AI built this and how.
- [Project timeline](docs/TIMELINE.md) — what was done and roughly how long it took.
- [Changelog](CHANGELOG.md).
- [Polska wersja](README.pl.md).

## License

[MIT](LICENSE) © 2026 Full Stack team
