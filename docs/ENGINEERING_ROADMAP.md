# GTH PRO master engineering roadmap

Zero-Rewrite / Harden-Existing-Modules. Security > working build > architecture > performance > premium UI. One reviewed task at a time; do not mark complete until exact source, tests, deployment and live evidence agree.

- [x] TASK-01 COMPLETE (80d66869) — Central deep-link factory, affiliate routing and strict link sentinel. Production release 46695716941.
- [x] TASK-02 COMPLETE — Central media factory, licensed real static photography, per-view deduplication, Workers-safe WebP uploads and dossier PDFs; PR #279. Production release 46794180038. Preserve all TASK-01 contracts.
- [x] TASK-03A COMPLETE (b431dd72) — Supabase Unbreakable Shield application hardening; production release 46833777696. Review-only index maintenance remains on hold.
- [x] TASK-03 COMPLETE (73d144f0) — Destination and supplier identity audit, corrective PR #289; guarded production release 47087563377, verified Worker e85a14d4-e62f-40e9-9929-63b569d0b057 (2026-12-03).
- [ ] TASK-04 — In progress: SEO crawlability, canonical and sitemap quality; isolated review and live acceptance required.
- [ ] TASK-05 — Proposed: performance, caching and resource budgets.
- [ ] TASK-06 — Proposed: existing conversion and enquiry workflows.
- [ ] TASK-07 — Proposed: operational observability, access and security review.
- [ ] TASK-08 — Proposed: full cross-pillar regression and production acceptance.
- [ ] TASK-09 — Global GeoIP Currency, Locale & Multi-Market Pricing Engine: Edge GeoIP (`cf.country`) + cached zero-cost FX rates, consistent currency/locale rendering and affiliate handoff preservation across flights, hotels, tours, and real estate.
- [ ] TASK-10 — City Mobility & White-Label Transport Hardening: End-to-end hardening of `transport.gthproglobal.com`, `/transport`, `/transfers`, 12Go/Bookaway handoffs, and Mumbai/Kolkata/global mobility route verification.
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
