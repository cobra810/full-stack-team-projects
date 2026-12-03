# Testing

The project ships with an automated test suite that runs on **Node.js** with no
external dependencies and no Cloudflare account needed.

```bash
npm test
```

## What is tested

### `tests/api.test.mjs` — API unit tests

The Pages Function exports `onRequest(context)`, so it can be called directly in
Node with a tiny in-memory KV mock (`MemKV`) and standard `Request`/`Response`
objects. This exercises the real server logic:

- **Auth** — correct credentials pass; a wrong password or user is rejected
  (401); with no password hash configured the API fails closed (refuses writes).
- **Write protection** — creating projects/tools without valid credentials is refused.
- **Projects** — public read; member create/update/delete round-trip; oversized
  images are dropped, valid ones kept.
- **Tools** — public read; create validates required fields (400 when missing);
  update and delete work.
- **Board** — public read; empty posts are rejected; create/delete work.
- **Contact** — public submit validates the e-mail address (400 on bad input);
  the inquiry list is member-only; delete works.
- **Events** — public read returns a list.
- **Edge cases** — unknown routes return 404; a missing KV binding returns 503.

### `tests/static.test.mjs` — structural checks

These guard the things that break easily:

- every main section exists in `index.html`;
- the navigation links to every section, including **Tools**;
- referenced assets exist on disk;
- the API wires up all public routes;
- **the password hash comes from the environment secret**, never from source;
- **no secret, hash or personal path is committed anywhere** in the repository;
- Projects, Board and Tools are **single-column (stacked)** in CSS;
- pagination is configured at **6 per page**;
- Tools is a routed sub-page hidden from the main scroll.

## Manual / end-to-end checks

Before a release, the following were verified against the live site:

1. The site loads and lists projects and tools.
2. Sign-in rejects a wrong password (401) and accepts the group password.
3. Adding a project or tool makes it appear immediately and persists after a
   refresh and from another browser.
4. Board posts render stacked; with more than 6 posts a pager (`‹ 1 2 ›`) appears.
5. The Tools sub-page opens from the nav and returns via "Back to site".
6. The inquiry form records a submission and shows it under **Inquiries** to a
   signed-in member only.

## Validation & security checks

Run before making the repository public:

- **W3C HTML** (Nu validator): *0 messages*.
- **W3C CSS** (Jigsaw): *0 errors* (only vendor-prefix / CSS-variable notices).
- **JavaScript**: every file parsed with `node --check`; **JSON**: every file parsed.
- **Secrets**: a scan finds no password, hash, token or personal path in the
  repository; secrets live in the environment (Cloudflare variable /
  OpenBot vault), never in the code.
- **Deployment**: only public files are published; tests and docs are not served.

## Continuous integration

The suite has no dependencies, so any CI service can run it with a single
`npm test` step. On GitHub Actions this is a small workflow that runs
`actions/checkout`, `actions/setup-node` and `npm test` on every push and pull
request.

> Note: adding a workflow file to GitHub requires a token with the `workflow`
> scope (or the GitHub web editor). It is kept separate from the app code on
> purpose.
