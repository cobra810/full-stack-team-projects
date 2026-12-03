# Changelog

All notable changes to this project. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/).

## [1.0.0] — 2026-12-02

### Added
- Team **Projects** list with author, GitHub repo, live site, tags, date and an
  optional preview image (compressed in the browser).
- **Events** section auto-filled with upcoming London tech events by a scheduled
  routine.
- **Board** — a community wall where members post news, links and photos.
- **Tools** — a separate sub-page (opened from the navigation) listing useful
  tools and sites, with search and category filters.
- **Work with us** — a pitch plus a project inquiry form, with inquiries visible
  to signed-in members only.
- Group sign-in (server-checked password, stored only as a SHA-256 hash).
- Cloudflare Pages Function API backed by a KV store (shared, server-side data).
- Pagination of **6 items per page** on every list, rendered single-column.
- Automated test suite (`npm test`, 19 tests) and a ready-to-add GitHub Actions CI workflow.
- Documentation: README (English + Polish), architecture, testing and AI disclosure.
- Clear labelling that the project was built by an AI agent (vibe coding).

### Security
- The group password hash is read from the environment secret `GROUP_PASS_SHA256`,
  never committed. Added tests that fail if a password, hash or personal path is
  committed, and a deployment that publishes only public files.

### Fixed
- Lists that rendered side by side are now stacked one under another.
- Removed an events column that left a large empty gap on the projects page.
- Avoided a stale-cache view after deploys.
