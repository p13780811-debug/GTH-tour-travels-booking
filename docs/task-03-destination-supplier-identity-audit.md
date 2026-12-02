# TASK-03 — Destination & Supplier Data Quality / Identity Audit

## Checkpoint 1 — 2026-12-02

Scope: existing destination and supplier identity audit; no rewrite, dummy data, live DB writes, provider calls, new paid services or changes to protected application code. Base main `149c0049dd7a0e84c5c7649284c457ff612a94c4`. TASK-03A production release run 46833777696 succeeded with source `b431dd721157eee5f7bc5444186941d9cb44e2d2` and active Worker version `60f4b708-36e8-40c8-ae0f-0c21eee4cabb`. Index maintenance remains separately held.

The roadmap expansion is an independent, six-line doc-only commit `ddcfd2de0867281a523224ac076465054d7497f1`; existing roadmap task lines and checkboxes remain unchanged, as requested. Its original TASK-02 checkbox is stale and it has no standalone TASK-03A entry; the actual live evidence is recorded here without changing those historical lines.

## Read-only database baseline

Direct aggregate SELECTs against current public tables, no record content exported. Administrative metadata/aggregate visibility is not proof of anonymous visibility, supplier inventory availability or booking rights.

| Measure | Count |
|---|---:|
| Active destinations | 38,671 |
| Active destinations with blank/null stored country | 99 |
| Active destinations with blank/null country code | 100 |
| Non-null country codes failing uppercase ISO2 shape | 0 |
| Active destination slugs failing allowed shape/length | 0 |
| Repeated active slug groups | 0 |
| Cross-country repeated active slug groups | 0 |
| Hotel catalogue rows | 33,929 |
| Hotel catalogue missing country code | 33,483 |
| Hotel catalogue missing city | 26,221 |
| Hotel catalogue missing source ID | 0 |
| Hotel catalogue repeated (source, source_id) keys | 0 |
| Stored WeGoTrip product records | 654 |
| WeGoTrip records flagged source_verified | 654 |
| WeGoTrip missing or malformed country code | 0 |
| Hotel booking link records | 0 |
| Currently eligible exact hotel booking mappings | 0 |

These metrics are snapshots, not permanent invariants. Missing country and missing city counts overlap; they must not be added as distinct records. Supplier verification flags were inspected, not independently reverified against live suppliers. An extraction region hint is not sovereign-country verification. Zero booking mappings is not evidence of zero affiliate destination-search capability.

## Source inspection

- `src/lib/destinations/country-identity.ts`, `geography.ts` and `detail-link.ts`: exact stored geography is intentionally separate from editorial display inference; country query filters are retained only when backed by stored country. Keep this distinction.
- `src/lib/mobile/destination-catalog.ts`: mobile cards and detail cache currently use slug-only identity and a maybeSingle lookup; no collisions exist in the current active dataset, but future repeated slugs could fail or resolve incorrectly. Audit the complete mobile route, saved research and link contracts before proposing changes.
- `scripts/qa-worldwide-destination-catalogue.mjs`: current audit checks duplicate slugs while detail-link comments permit legal cross-country duplicates. Reconcile the intended identity invariant with actual schema and exact route semantics before changing any gate.
- `src/lib/tours/destination-partner-catalog.ts`: existing provider allowlists and exact Klook/GetYourGuide product links distinguish curated links from live supplier rates/media entitlements. Do not promote search links into exact products.
- `src/lib/tours/supplier-catalog.ts`: existing WeGoTrip payload cap, bounded fetch and completed-response snapshots are retained; verify supplier city-country joins and product identity without new supplier calls.
- Hotel booking mappings are empty at the snapshot. Preserve directory-only status and exact-property verification gates; do not fabricate bookings, images, ratings, prices, locations or provider IDs.

## Next audit sequence

1. Inspect actual uniqueness constraints, country code/name mapping, legacy null-country routing and cross-pillar destination identity joins. Compare source-backed country values to inferred labels without persisting inferred data.
2. Trace supplier product identity and destination membership, including actual source attribution, exact provider IDs, duplicate keys and verification age. Keep search handoffs distinct from verified product inventory. Identify coverage gaps explicitly rather than substitute another city.
3. Inspect hotel extraction hints and coordinate provenance. Propose bounded offline review-only enrichment, using source evidence and distinguishing region hints from verified city/country. No inference-based database writes.
4. Add narrowly scoped regression checks for verified findings, including malformed/ambiguous identity and cross-country routing. Preserve existing Link/Media/Supabase sentinels and affiliate handoffs. No application modification before source-contract inspection and a reproducible failing case.
5. Review the exact diff, run CI and obtain separate release approval. No database index DDL, ingestion execution or production deployment authorized by this checkpoint.

Checkpoint status: STARTED — aggregate and source baseline completed; full identity audit, remediation, CI and production acceptance remain pending. No live records or schema changed.
