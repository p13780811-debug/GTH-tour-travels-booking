# TASK-04 — isolated SEO hardening

Original base: `e048c9161534317afce2ad48ddca748c0b934f82`; reconciled with main `6fba9a6ecf8ce186f07f1bf8b1d33e19daeb7bf5`. TASK-03 corrective PR #289 merged at `73d144f0`, guarded release 47087563377 verified all live gates. Preserve its exact-first country-suffix lookup and keep the approved Mumbai country canonical distinct from the different legacy row.

## Verified source findings and fixes
- The daily monitor rejected the approved mobility shard family. Accept all seven existing kinds, validate every URL in sampled shards, and retain the existing bounded first/last shard sampling (up to 14).
- Reject private/robots-excluded sitemap entries before fetching detail pages, and flag duplicate canonical tags. Retain publication and source-quality gates.
- Country-qualified destination URLs collapse to the bare canonical only when an existing bounded cached anonymous lookup proves the same stored record ID. Ambiguous or unavailable bare lookups retain the exact country-qualified canonical. Metadata and breadcrumb use the same helper; routing/affiliate handoffs unchanged.
- Guard siteUrl against authority/backslash/control-character escape. No environment flags or SEO eligibility thresholds changed.

## Acceptance
Run existing SEO, identity, media, link, security, build and relevant browser checks at exact head; inspect live public HTML, sitemap and robots on guarded deployment. Keep 53-entry verified index snapshot untouched. Google Search Console indexing and rankings require authenticated inspection; do not claim from site-side checks. Direct public web retrieval was unavailable during preparation. No live DB writes, schema changes, new paid service or UI/Global CSS changes. No production release until exact CI and predecessor release verified.
