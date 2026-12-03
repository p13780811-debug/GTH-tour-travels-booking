# TASK-07 — Operational observability and access review

Implementation candidate, not a production security certification. Reuse the existing daily route availability job; keep its public smoke step, schedule and permissions unchanged. Add an offline regression suite and an anonymous access check to scheduled/manual runs. The fixed production URLs are four existing admin GET handlers whose first operation checks the caller's session. No credentials, redirects, response body collection, DB calls, new paid service, new schedule or deployment changes. Limit concurrency to two and each request to ten seconds. Output only fixed paths, status, rounded elapsed milliseconds and finite outcome codes; 401/403 plus no-store and no evidence of shared caching is required. A 200 or redirect, unavailable service or missing cache protection fails; do not infer authenticated RBAC or RLS correctness from anonymous denial.

## Operational triage
- Unexpected status: inspect existing guarded release evidence and request routing; do not follow a redirect or submit test data.
- Unsafe cache: treat as an access-boundary incident, restrict exposure using the existing approved rollback runbook and investigate edge/route cache headers. Do not copy response bodies into logs.
- Timeout or network failure: use the existing Cloudflare aggregate metrics/release diagnostics. Distinguish missing observations from zero incidents.
- Keep existing admin-auth, Supabase, security and release guards intact; separately verify access roles and secret rotation through authorized owner review. No production token, DNS, WAF or database changes in this task.

Acceptance: offline fixture suite, all eligible exact-SHA CI checks and existing production availability checks; then separately verify scheduled live monitoring results and release state before marking the roadmap complete.
