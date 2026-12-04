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

## Owner-authorized media recovery — same PR #292

Live Chromium run 47371458258 on verified production 97a5f2d0 found all 18 default A–Z destination cards missing photography at both tested widths; Brisbane and Segovia mapped-city cards lack photos, London/Barcelona were absent from the sampled guides, and existing guide rails repeated originals. Do not treat missing photos as verified wrong-city photos. The separate consolidation job also reported external tender-source HTTP 504; no test bypass.

- Reuse existing MediaResolverSession and asset registry; new approved pool keys country ISO2 + canonical slug + normalized city, with exact mapped-city matches only when unique. Ten distinct reviewed originals maximum per identity, SHA-256/source-page deduplication, text-only cards when exhausted. Existing exact curated editorial and published guide media are retained provisionally without claiming new rights verification.
- Static storage: existing Cloudflare ASSETS from `public/images/destinations/` with content-addressed WebP files and public attribution.json. No new object store, paid plan, live DB mutation or runtime provider search. Existing guide publication/SEO contracts unchanged.
- Offline bounded collector uses Wikipedia/Wikimedia first, then Pexels/Pixabay only with explicitly configured offline keys. Outputs private review candidates and coverage; never copies candidates to public or marks them approved. Inspect original source/license and photo subject independently before publication; add approved manifest rows with review evidence and verified bytes. Runtime refuses unapproved rows and matches exact city/slug/country.
- Initial review targets are the 18 observed default directory rows plus Brisbane, London, Barcelona, Segovia, Mumbai, Paris and Dubai; the seven additional canonical identities were verified by a read-only active destination query. Other catalog entries remain available, not removed or misrepresented. Candidate collection is not publication or proof of ten photos per city.
- The approved new manifest starts empty until actual photo/license review. Existing live acceptance remains fail-closed: require all 18 default A–Z results and target guide media checks on the exact newly deployed source; do not relax the live audit or claim completion on an empty pool. Before release, separate exact candidate QA from post-deployment production acceptance (the current baseline live check is intentionally not green while production still has the defect).

## Candidate checkpoint: 4 December 2026

- The scheduled TASK-07 evidence is historically verified: run 47282018580, 20 public routes with zero failures and all 4 anonymous boundaries returned 401/no-store.
- The earlier TASK-08 pre-release browser baseline genuinely failed. That result is not erased by fixing the loader fixtures or dropping the obsolete slug-only assertion.
- The reviewed candidate includes media for 12 of the 18 observed first-page target cities and all four Guides acceptance targets. Six directory cities still need exact, suitable, rights-reviewed photos: Afak, Aïn Azel, Aïn Deheb, Alem Ketema, Alem T’ena and Alemaya. No adjacent city, generic flag/map or guessed photo is published as a replacement.
- Next acceptance needs an exact candidate on a protected preview, the prescribed 18/18 and 4/4 browser checks, and independent pre/post version verification on the reviewed guarded production release. Never mark TASK-08 complete from this checkpoint.
