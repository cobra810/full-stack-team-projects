# Project timeline — what was done, and roughly how long it took

> 🇵🇱 Polish version: [`TIMELINE.pl.md`](TIMELINE.pl.md)

This page records **how the project was built and where the time went**. It is
part of the *vibe-coding* experiment: a human described what they wanted in
plain language, and an AI agent did the work. Times are **approximate** and
given in UTC; they cover two working sessions.

> No private details are recorded here — only the shape of the work.

## Summary

| | |
|---|---|
| **Sessions** | 2 |
| **Approx. active time** | ~4 hours in total |
| **Approx. model cost** | ≈ $1.13 USD |
| **Written by** | 100% AI agent (OpenBot `CEO`, model `deepseek/deepseek-v4.1-flash`) |
| **Human role** | goals, product/content decisions, review, providing access |

## Session 1 — build the product (2026-12-02, ~09:50–12:25)

| Approx. time | Work done |
|---|---|
| 09:50–09:58 | Created the site on Cloudflare Pages: group sign-in (server-checked), projects list stored in KV, add/edit/delete. |
| 10:00–10:07 | Added the community **Board** — posts with text, a link and an optional photo (compressed in the browser). |
| 10:07–10:11 | Added **automatic London events** and a weekly scheduled refresh. |
| 10:13–10:15 | Added the **"Work with us"** section and the project inquiry form (visible to members only). |
| 10:16–10:22 | Explained GitHub "read-only" sharing; added a **preview image** to each project. |
| 10:24–10:28 | Layout feedback loop: moved the image to the right, then filled the empty gap. |
| 10:29–10:35 | Added **pagination** (6 per page) to projects, events and the board. |
| 10:40–10:48 | Confirmed behaviour with the group; drafted the first board post and a short pitch. |
| 12:21–12:23 | Fixed a layout bug: lists now stack **one under another**. |

## Session 2 — tools, docs, repo, security (2026-12-03, ~09:20–10:20)

| Approx. time | Work done |
|---|---|
| 09:20–09:24 | Added the **Tools** sub-page (hidden in the navigation), seeded 9 tools, then stacked the layout. |
| 09:24–09:28 | Published the first **Board post**; verified board pagination. |
| 09:28–09:46 | Prepared the **repository**: automated tests, docs (architecture, testing, AI disclosure), English + Polish READMEs, screenshots, CI workflow. |
| 09:46–09:48 | Turned the user's photo into the **icon / logo** (header mark + favicons). |
| 09:48–09:52 | **Security fix:** the site no longer serves test/doc files, and the password was removed from the client code. |
| 09:52–10:05 | **GitHub:** created the private repository and pushed the code; resolved token/permission issues along the way. |
| 10:05–10:15 | **Validation:** W3C HTML (0 messages) and CSS (0 errors), JS/JSON checks, and a secrets/personal-path scan. |
| 10:15–10:20 | **Security hardening:** moved the password hash to a server environment secret; added tests that fail if a password, hash or personal path is ever committed. |

## Cost of the experiment

All figures come from the session logs (token usage reported by the model
provider, OpenRouter) and cover the two sessions above.

| Metric | Value |
|---|---|
| Model | `deepseek/deepseek-v4.1-flash` |
| Assistant turns | 520 |
| Input tokens | 563,119 |
| Output tokens | 384,584 |
| Reasoning tokens | 201,916 |
| Cache reads | 82,717,312 |
| **Total tokens processed** | **≈ 83.7 million** |
| **Model cost (USD)** | **≈ $1.13** |
| Hosting / database | free (Cloudflare Pages + KV free tier) |
| Code hosting | free (private GitHub repository) |

So a complete, tested and deployed product cost **about one US dollar** in model
usage. Most of the token volume is cheap *cache reads* (the conversation being
re-sent as context); the billable input and output are a small fraction.

*(Cost is as billed by OpenRouter; token counts are the sums recorded in the
session logs. Figures are approximate.)*

## Where the time actually went

Most of the time was **iteration**, not typing:

- **Building features** (about half the time) — each feature was written,
  deployed and clicked through on the live site.
- **Feedback loops** (about a quarter) — the human reviewed, asked for changes
  ("one under another", "make the question general"), and the AI adjusted and
  re-deployed.
- **Hardening and packaging** (about a quarter) — tests, documentation,
  screenshots, security fixes and the private GitHub repository.

The point of recording this is simple: a complete, tested and deployed product
was produced in roughly **two short sessions**, driven by plain-language
instructions — which is what makes it a useful snapshot of what *vibe coding*
can do today.
