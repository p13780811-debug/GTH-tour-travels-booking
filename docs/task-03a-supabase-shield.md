# TASK-03A — Supabase Unbreakable Shield / checkpoint 1

Base: 1cd63ec26227cc1492fa0c3b37a021dd45d15fdb. TASK-02 release run 46794180038 completed successfully, including 68 live media scenarios and 52 route smoke requests.

## Read-only baseline
The previous production smoke verified registry upstream 2088 ms and a repeat edge HIT. This is not a database-only timing or a permanent latency guarantee. The current stats snapshot from pg_stat_user_tables shows hotel_catalog ~33928 live and 3644 dead tuples, 66 sequential / 21365 index scans; tenders ~586 live and 5 dead tuples, 0 sequential / 11831 index scans. Statistics are estimates, reset-dependent, and zero estimates on other tables do not prove empty tables. No production query plans or additional indexes have been approved.

## Implementation checkpoint
- Repository tree has 990 tracked source/script blobs; Sentinel scans tracked JS/TS/Python files and reports candidate DB calls, wildcard projections and public secret-like names by file/line only. Baseline comparison rejects increases in wildcard or public-secret-name findings per file. This is a first heuristic gate, not a complete dataflow or SQL audit. Existing findings require manual triage.
- Server-only public read shield: one bounded signal composed with caller cancellation, sanitized failures and short per-operation cooldown after repeated completed failures. Never shares promises or credentials across Worker requests; no abandoned race with I/O. Integrate only with SDK reads that honor abort signals.
- Mobile destination page/detail reads use the shield with the original 3500 ms deadline, narrow projection, existing 24-record page and existing cache. Errors/malformed responses throw before successful cache storage; genuine empty results remain distinguishable. No global Supabase client changes, private cache changes, new bindings or paid services.
- Separate CI checks inventory and regression tests. Existing security, Link, Media, OpenNext and production gates remain unchanged.

## Remaining work
1. Review full inventory against actual query call chains; verify plan and index metadata read-only. Identify N+1, cursor candidates, broad selects, unbounded calls and exact count cost. Do not silently change existing pagination or partner routes.
2. Extend the shield only to verified server-side public readers with contract tests. Do not modify protected recovery scripts or authenticated/mutation paths. Review cacheability and freshness per endpoint; measure hit rates rather than claim 90%.
3. Plan paced offline 50–100 record batches with backoff and resumable checkpoints, without running writes. Prepare separately reviewed index-only recommendations, never auto-apply SQL or invent migration targets. Existing live schema/data must remain untouched.
4. Verify all CI, review the exact diff, and obtain separate release approval. No direct production deployment of TASK-03A.

No live schema/record changes were made by this checkpoint.

## Second checkpoint — hotel pagination and sync safety
- Sequential hotel pages carry a validated, scoped keyset cursor; legacy page-number clients remain capped at 100. Anonymous successful exact counts are cached for 60 seconds in bounded isolate-local maps, not shared across authenticated/cookie requests; totals are short-lived snapshots, not an exact live inventory guarantee. All hotel API DB operations use a composed request deadline and operation timeout. UI changes are data-loading only, no styling changes.
- Hotel OSM imports cap batches at 100; CSV tender and official tender imports retain 50, supplier tours retain 30, attractions retain 100. Existing auth/project gates remain in place. Serial pacing (5.5s minimum after completed write), bounded retry/backoff, Retry-After support and stop-on-long-throttle are covered by offline tests. No new ingestion was executed. Separate runners can still contend: this is per-process pacing, not a global throttle guarantee.
- Review-only SQL: docs/review/task-03a-index-rls-review.sql. All DDL is commented. Duplicate definitions inspected read-only; primary and constraint-owned indexes preserved. Targeted trigram/ordered index candidates require plan verification and separately approved maintenance. RLS was enabled across all returned public base tables, but full policy/grant/view verification remains review work.
- Shared browser/auth Supabase client remains unchanged in behavior; importing server-only guards there would break client bundles and mutation/auth semantics. Server readers must opt into the shield separately.

## Third checkpoint — public-reader coverage
- Separate server-only anonymous client factory; the existing browser/session client remains behavior-compatible. Integrated bounded guards into mobile lists/details, destination catalog, mobility database lookup (unchanged snapshot recovery), OSM place reads, public property detail, registry Next fallback/comparison and tender cache refresh. Native Worker recovery and all authenticated/privileged paths remain untouched.
- Legacy destination endpoint no longer selects wildcard columns; bounded active public projection. Remaining heuristic findings require source-by-source review; the sentinel does not assert that all private/admin or provider queries are covered.
