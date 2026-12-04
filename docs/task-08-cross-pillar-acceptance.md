# TASK-08 — Cross-pillar regression and production acceptance

Candidate only. Reuse the existing full production build, OpenNext and 5 MiB Worker gate, security/data/media/link Sentinels, real-estate and private enquiry regression suites, Tender and Stadium QA, mobile Chromium, SEO and read-only public route checks. Append only the exact acceptance script to relevant PR path filters. The existing recovery audit and OpenNext workflows already match scripts/cloudflare-*.mjs. No application, UI, CSS, provider, database or deployment changes.

## Acceptance sequence
1. Complete TASK-07 review independently; reconcile with the latest main and re-run every eligible gate on the exact new head. A skipped mandatory workflow or failed check is HOLD.
2. Confirm the protected branch and all required checks are green, and review any push-triggered writers before an authorized merge. Do not dispatch GTH Production Check manually: its non-PR ingestion job can write data.
3. After independently authorized guarded production release, use the existing release's exact merge/source SHA and run ID. TASK08 Cross-pillar acceptance evidence manually verifies candidate checks, required workflow paths, exact merged ancestry and successful deploy/post-deployment jobs. Only a release-workflow-only change after the candidate merge is allowed by the evidence verifier. Any further runtime changes require a fresh reviewed candidate.
4. Reconfirm current active Worker version via existing read-only Cloudflare access, inspect production route/booking/SEO/private-cache/identity evidence and rollback receipt. A historical successful run does not establish the current active version or supplier booking success. Record the actual evidence before marking TASK-08 complete.

No deployment, production writes, secrets, extra schedule or paid services are authorized by this PR. Fixtures verify the evidence validator and do not impersonate live results.

## TASK-07 dependency and actual production media gate
Scheduled run 47282018580 on cc5bcffb completed 5 offline tests, 20 public routes and 4 denied/no-store private boundaries with zero failures. TASK-08 live browser gate checks default destination page 1 (City A–Z), real image load and named guide cards, records card image URLs, attribution and screenshots on desktop/mobile, and checks exact current Worker version before and after. Unverified or absent identities fail closed; do not mark complete from a generic Sentinel success. No supplier navigation or database writes.
