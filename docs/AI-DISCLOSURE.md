# AI Disclosure — a "vibe coding" experiment

> **In short:** this application was designed, built, tested, documented and
> deployed by an **AI agent**, working under a human's direction. The human set
> the goal, made the product and content decisions, provided access, and
> reviewed the result. The AI wrote the code and everything around it.

> **No code in this repository was written by a human.** Every file — the front
> end, the serverless API, the tests, the screenshots and this documentation —
> was produced by the AI agent. The human did not type code; they gave
> instructions in plain language and reviewed the output.

## What "vibe coding" means here

*Vibe coding* (a term popularised in 2025) is building software by describing
what you want in natural language and letting an AI write the code, while the
human mostly guides, decides and reviews. This repository is a real, complete
example of that: a person with an idea, an AI agent with tools, and a working,
tested, deployed product at the end — in a single working session.

It is kept as an **experience** to show how far AI-assisted building has come:
not a step-by-step tutorial, but a snapshot of a real project that was shipped
this way.

## Which AI, and how it was used

| | |
|---|---|
| **Agent** | `CEO` — an autonomous OpenBot teammate running locally on the human's computer |
| **Model** | `deepseek/deepseek-v4.1-flash` (via OpenRouter) |
| **Harness** | `pi` coding-agent harness (used for tool calls: shell, files, browser) |
| **Mode** | The agent ran unattended tool loops: it wrote files, ran commands, deployed and tested the live site |

The agent had access to the local shell, the file system, a private browser and
the Cloudflare API. It used them the way a developer would: edit → deploy →
open the live site in a browser → verify → fix → repeat.

### Tools and services used

| Purpose | Tool / service |
|---|---|
| Agent runtime | **OpenBot** (local teammate `CEO`) |
| Language model | `deepseek/deepseek-v4.1-flash` via **OpenRouter** |
| Coding harness | **`pi`** coding-agent harness |
| Hosting | **Cloudflare Pages** |
| Data storage | **Cloudflare KV** |
| Version control | **Git** + **GitHub** (private repository) |
| Live testing | OpenBot's private browser (Chrome DevTools Protocol) |
| Image resizing (icons) | PowerShell `System.Drawing` |
| Secrets | OpenBot Vault (tokens stored outside the code) |

## Division of work

| Human | AI (the agent) |
|---|---|
| Set the goal and requirements ("a shared site for our group") | Chose the architecture: Cloudflare Pages + a Pages Function + KV storage |
| Approved the idea and the sections (Projects, Events, Board, Tools, Work with us) | Wrote all of `index.html`, `assets/style.css`, `assets/app.js` and the API |
| Dictated content, e.g. the wording of the first Board post | Seeded the initial Tools list with 9 useful tools |
| Gave feedback and corrections (e.g. "items should be one under another", "make the question general") | Renamed/reworked code, fixed layout bugs, redeployed each time |
| Provided Cloudflare access (an API token, stored in a vault — never in code) | Configured the KV namespace, deployed, and ran live end-to-end tests |
| Reviewed the final result | Wrote the automated tests, the README, this document and the screenshots; provided a ready-to-add CI workflow |

The AI never had the human's Cloudflare password in plain text; it used a token
that the human created and that was kept outside the source code.

## Process (and honesty about mistakes)

This was **not** a single perfect pass. It was a fast, live loop:

1. Build the page and API.
2. Deploy to Cloudflare Pages.
3. Open the real site in a browser and click through it.
4. Find a problem (for example: the project and board lists rendered side by
   side; an events column left a large empty gap; a form field was read as the
   wrong value) and fix it.
5. Re-deploy, re-check, and only then move on.

So the honest claim is **not** "the AI makes no mistakes". The claim is that the
AI **finds and fixes its own mistakes quickly**, because it can build, deploy and
test in one loop — and that the automated test suite (`npm test`) now guards the
behaviour so a later change cannot silently break it.

## The working model: a human director, an AI builder

What this experiment shows is not merely "an AI wrote some code". It shows a
working model a company can use **today**:

- The **human is the creator and verifier** — they set the goal, make the
  product and security decisions, review the result, and stay accountable.
- The **AI is the builder** — it writes, deploys, tests and iterates at speed,
  inside the guardrails the human sets.
- **Security is a first-class requirement from the start**, because the person
  directing the work makes it one. In this project that meant: server-side
  hashed authentication, the password hash kept in a server secret (fail-closed
  if absent), no credentials committed (enforced by tests), only public files
  deployed, input validation and size limits, and validated markup.

The scarce skill shifts from *typing code* to **judgement**: deciding what to
build, what "good" looks like, and what must never be compromised. That is
precisely the role a company needs a person to hold — and the part an AI cannot
be accountable for.

## Why this is a useful test

This repository is kept as a small, real experiment in what AI can do today:

- A complete product — UI, API, storage, auth, deployment — went from an idea to
  a live URL in a single working session.
- The result is **tested** (19 automated tests), **documented** (this file and
  the README) and **version-controlled**.
- A non-programmer could direct the work in plain language and get a working,
  deployed application — with the human still owning the decisions.
- It was cheap too: roughly **$1.13** of model usage and about **4 hours** of
  time. See [the timeline](TIMELINE.md) for the full time and cost breakdown.

It is a snapshot of how far AI-assisted building has come: not a replacement for
judgement, but a very fast pair of hands.
