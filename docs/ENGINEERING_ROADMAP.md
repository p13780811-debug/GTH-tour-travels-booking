# GTH PRO master engineering roadmap

Zero-Rewrite / Harden-Existing-Modules. Security > working build > architecture > performance > premium UI. One reviewed task at a time; do not mark complete until exact source, tests, deployment and live evidence agree.

- [x] TASK-01 COMPLETE (80d66869) — Central deep-link factory, affiliate routing and strict link sentinel. Production release 46695716941.
- [ ] TASK-02 — Central media factory, licensed real static photography, per-view deduplication, Workers-safe WebP uploads and dossier PDFs; PR #279. Preserve all TASK-01 contracts.
- [ ] TASK-03 — Proposed next gate: existing destination and supplier data quality / identity audit.
- [ ] TASK-04 — Proposed: SEO crawlability, canonical and sitemap quality.
- [ ] TASK-05 — Proposed: performance, caching and resource budgets.
- [ ] TASK-06 — Proposed: existing conversion and enquiry workflows.
- [ ] TASK-07 — Proposed: operational observability, access and security review.
- [ ] TASK-08 — Proposed: full cross-pillar regression and production acceptance.

TASK-03 through TASK-08 labels are provisional sequencing, not authorization to implement or replace any existing modules. Exact scope must be confirmed against the owner's roadmap before implementation.

## Release gates
- Preserve main and existing open work; pin reviewed commit; never bypass failures.
- No new paid service, database mutation or infrastructure configuration change without explicit authorization.
- Check existing push-triggered writers before merging; a green PR does not prove no writes.
- Verify live version and public/privileged boundaries; retain guarded rollback.
