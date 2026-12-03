# TASK-05 — Performance, caching and resource budgets

Status: implementation candidate; NOT complete or live. Base: 48b2a9e30dfdd12edcdfa3175903210be49e5545.

## Scope
- Harden the existing regional JSON cache: actual UTF-8 bytes capped at 128,000; abandon the duplicate stream on overflow or after 2.5 seconds; preserve the original response, allowlist, TTL and retention.
- Apply the existing 1.5 MB HTML copy limit to static cache writes as well as catalogue writes; reject declared oversized responses; avoid awaiting tee cancellation.
- Extend the existing compile-only OpenNext gate to enforce an internal 5 MiB compressed Worker regression ceiling in addition to its 64 MiB raw limit. This is a project budget, not a claim about Cloudflare plan limits. Existing 4.42 MB historical observation is not the candidate measurement.
- Reuse the existing unit tests and compile-only workflow. No new services, production secrets, paid API requests, DB writes, UI, CSS, supplier or deployment changes.

## Acceptance
- Exact candidate CI green including existing security, link/media/data identity and browser gates; verify measured bundle and negative/positive cache regression cases.
- Before any release: finish TASK-03 guarded production acceptance and independently review TASK-04. Reconcile with current main, re-run exact-SHA checks and retain rollback.
- Separately authorized production verification: measure representative anonymous cache MISS/HIT, private and preview no-store, cold and repeated route status, latency and Worker CPU/5xx using actual telemetry. Do not claim a cache-hit rate or CPU result from unit tests or bundle size.
- No production change or task completion marker before review and live evidence.
