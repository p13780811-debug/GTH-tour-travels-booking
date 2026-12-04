# TASK-06 — Existing conversion and enquiry workflow hardening

Scope: existing Decision Desk requirements (property research, tender support, group travel), investor dossier and hospitality enquiry, property buyer modal, legacy project/inventory enquiry, and authenticated private inbox. No new capture platform, supplier contract, paid service, schema, RLS, runtime binding or global CSS changes.

- Private intake preserves consent, normalized fields, rate limits, bounded database requests and reference-based receipts. On concurrent duplicate insert, the matching stored fingerprint is required; different payloads conflict.
- Buyer RPC replay verifies all submitted normalized fields against the existing private row before confirming. Document retrieval is bounded and optional after a confirmed capture.
- Client retries preserve the exact in-memory payload and reference when outcome is uncertain; editing is unlocked only after a definite initial rejection. No personal data stored in browser persistence. Reload/navigation loses the in-memory retry state; do not claim cross-session deduplication.
- Legacy phone-only intake gains cross-origin rejection; it has no database idempotency key, so it must not be described as exactly-once. Existing property/inventory identity checks and rate budgets remain.
- Private operator updates preserve administrator checks and compare-and-set concurrency. Inbox clears prior results on reload/failure. No automated message sending or lead status advancement.
- Existing referral links, media allocation and supplier boundaries remain unchanged.

## Acceptance
Run existing private-enquiry QA (mocked application paths and disposable PostgreSQL), complete full CI/build, and verify public form rendering and private authorization without submitting production leads or sending messages. Review every main push-triggered writer before merge. Production release must use exact tested source and existing rollback guard. Keep TASK-06 unchecked until deployment and live evidence agree.
