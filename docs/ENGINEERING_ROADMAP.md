# GTH PRO master engineering roadmap

Zero-Rewrite / Harden-Existing-Modules. Security > working build > architecture > performance > premium UI. One reviewed task at a time; do not mark complete until exact source, tests, deployment and live evidence agree.

- [x] TASK-01 COMPLETE (80d66869) — Central deep-link factory, affiliate routing and strict link sentinel. Production release 46695716941.
- [x] TASK-02 COMPLETE — Central media factory, licensed real static photography, per-view deduplication, Workers-safe WebP uploads and dossier PDFs; PR #279. Production release 46794180038. Preserve all TASK-01 contracts.
- [x] TASK-03A COMPLETE (b431dd72) — Supabase Unbreakable Shield application hardening; production release 46833777696. Review-only index maintenance remains on hold.
- [x] TASK-03 COMPLETE (73d144f0) — Destination and supplier identity audit, corrective PR #289; guarded production release 47087563377, verified Worker e85a14d4-e62f-40e9-9929-63b569d0b057 (2026-12-03).
- [x] TASK-04 COMPLETE — SEO crawlability, canonical and sitemap quality; PRs #285, #290, #293, #295; live bounded sitemap/canonical and route audits passed; guarded release 47187982392; verified deployed source 97a5f2d0, Worker 5d3bee86-4fdd-43df-949d-42458ea84a62 (2026-12-03 UTC / 2026-12-04 IST).
- [x] TASK-05 COMPLETE — Performance, caching and resource budgets; PR #286, merged 3c365a48, 18/18 active checks GREEN; guarded release 47187982392; verified deployed source 97a5f2d0, Worker 5d3bee86-4fdd-43df-949d-42458ea84a62 (2026-12-03 UTC / 2026-12-04 IST).
- [x] TASK-06 COMPLETE — Existing conversion and enquiry workflows; PR #287, merged 5808a1cb, 22/22 active checks GREEN, live private authorization and public rendering passed (no writes); guarded release 47187982392; verified deployed source 97a5f2d0, Worker 5d3bee86-4fdd-43df-949d-42458ea84a62 (2026-12-03 UTC / 2026-12-04 IST).
- [x] TASK-07 COMPLETE — Merged PR #291 (c1a7a20b), candidate 28595778 with 11/11 active CI checks GREEN; post-merge scheduled monitor 47282018580 on cc5bcffb (2026-12-04): 5 offline tests, 20/20 public routes, 4/4 private access denials (401/no-store), zero failures and zero slow first responses. Runtime source 97a5f2d0 verified by release 47187982392.
- [ ] TASK-08 — Proposed: full cross-pillar regression and production acceptance.
- [ ] TASK-09 — Global GeoIP Currency, Locale & Multi-Market Pricing Engine: Edge GeoIP (`cf.country`) + cached zero-cost FX rates, consistent currency/locale rendering and affiliate handoff preservation across flights, hotels, tours, and real estate.
- [ ] TASK-10 — City Mobility & White-Label Transport Hardening: End-to-end hardening of `transport.gthproglobal.com`, `/transport`, `/transfers`, 12Go/Bookaway handoffs, and Mumbai/Kolkata/global mobility route verification. Audit thin bulk programmatic `/mobility/*` and `/attractions/*` sitemap entries, retain indexable hubs and high-quality eligible pages, use `noindex, follow` for genuinely thin noneligible pages without blocking their crawl; investigate the reported 173k GSC Discovered - currently not indexed entries without promising count reductions.
- [ ] TASK-11 — Stadium Tickets & Live Events Global Affiliate Pipeline: Global rollout of verified zero-payment affiliate handoffs (Ticketmaster, StubHub, Viagogo, SeatGeek) and canonical entity mapping across all stadium and destination pages.
- [ ] TASK-12 — Real Estate, MahaRERA & Storage Governance Engine: Paced, deduplicated MahaRERA + global property ingestion, scheduled `CONCURRENTLY` index maintenance runbook, and 500 MB Supabase free-tier storage governance.
- [ ] TASK-13 — Global Public Tenders Ingestion & Alert Pipeline: Hardened World Bank & procurement connectors, bid-prep workspace stability, and paced Supabase/GitHub Actions/Telegram tender broadcasting with zero throttling.
- [ ] TASK-14 — Zero-Cost Continuous Enrichment, DR Drill & Final Platform Certification: Source-verified zero-cost enrichment (OSM Overpass, Wikidata, Amadeus free tier), rollback/DR verification drill, full cross-pillar drift Sentinel, and final 14/14 production sign-off (`$0` extra cost).

TASK-03 through TASK-08 labels are provisional sequencing, not authorization to implement or replace any existing modules. Exact scope must be confirmed against the owner's roadmap before implementation.

## Release gates
- Preserve main and existing open work; pin reviewed commit; never bypass failures.
- No new paid service, database mutation or infrastructure configuration change without explicit authorization.
- Check existing push-triggered writers before merging; a green PR does not prove no writes.
- Verify live version and public/privileged boundaries; retain guarded rollback.

## Mandatory task continuity protocol (all tasks and corrective releases)
1. Latest main first: inspect the roadmap, current main SHA, open PRs, active deployments and preceding task's exact release evidence before implementation. Branch from current main; do not fork from an obsolete baseline or overwrite another task's work.
2. Inherit every approved security, data identity, affiliate, media, CSS/theme, API, database, cache and architecture contract. Preserve earlier tests and guards; extend them with precise, reviewed scope and immutable candidate evidence, never blanket bypasses.
3. One release at a time: the preceding dependent task must be merged, deployed and live GREEN before the next dependent task is merged or released. Parallel preparation is permitted only in isolated branches with explicit dependency and no conflicting edits; never certify against a stale base.
4. Shared-file coordination: inspect existing changes and open PRs for shared guards, workflows, configuration and documentation before editing. Integrate upstream changes rather than replacing files. Restrict authorized diffs to the task scope. Never force-push or bypass protection.
5. Pre-merge synchronization: reconcile with the latest main, preserve all previous changes, validate the complete diff and exact candidate SHA, and rerun affected previous-task and current-task checks, production build, security gates and browser QA. Count all active checks, separately identify justified skips; missing/queued/failed checks are not GREEN.
6. Recheck main, candidate SHA and dependency evidence immediately before merge. If main or head advances, invalidate stale certification, reconcile and rerun relevant CI. Use expected-head protection and verify the merged tree matches the tested candidate. No unrelated deployment or writer activation.
7. Completion sequence: implementation -> exact-SHA CI GREEN -> conflict-free merge -> guarded deployment of the reviewed tree -> exact live version, public routes and private boundary verification -> roadmap [x] with commit, run and live evidence. A failed deployment or successful rollback is not completion.
8. On failure, stop dependent releases; preserve the previous verified production version and diagnose the exact root cause using logs and bounded read-only probes. Repair only the approved scope, retain rollback, rerun regression gates and record evidence. Do not weaken a check to achieve GREEN.
9. Security and cost invariants: centralized Global CSS/UI preserved unless explicitly approved; no secret exposure, live database writes, paid resources, DNS changes or privileged operations without explicit authorization. Keep CI fixture-only where applicable and inspect push/schedule/dispatch writer triggers before changes.
10. Apply this protocol to every coding session and task handoff. Record the current base/head, dependencies, changed paths, exact CI totals and release disposition; do not claim verification that did not occur.
