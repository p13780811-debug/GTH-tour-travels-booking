# PR #264 — real app photography and final UI evidence

Base: `cc5bcffb2e6c347392639a24c2a49714f0dbb4a5` (`main`, TASK-01–07 inherited). The final PR head identifies the exact source revision; the owner controls merge and guarded production release. No production deployment, database mutation, secret change, DNS change or paid API operation was performed.

## Binding and provenance

- 29 newly reviewed exact-location WebPs: actual photos for all 11 stadium/circuit guides and 18 photographs for 17 cities/destinations. City/country/venue matching is exact. A city skyline cannot substitute for a venue; unknown identity never becomes MCG, Mumbai or a guessed capital.
- Five additional licensed category photographs represent hotels, guided tours, real estate, procurement construction and travel protection. They do not claim a specific available room, property, notice or tour. Existing verified supplier images and product booking identities remain authoritative.
- All additions retain author, canonical Commons file page, license and adaptation notice, SHA-256, actual Git blob, subject and review date. Static WebP dimensions are 960×540 and each file is below 350 KB. Photos load directly from static assets, with no runtime optimizer or source-search API.
- Existing TASK-02 resolver sessions deduplicate underlying source identity. Derivatives retain aliases to their original asset. Missing/exhausted exact photography stays text-only. App-only category assets require explicit opt-in, preserving public selections.
- `scripts/enrich-static-media.py` prepares candidates only. Its explicit bounded location mode checks exact-entity Commons files first, then server-only Pexels credentials if configured. Pexels search position is never accepted as location proof. No Pexels requests were made in this review; no new endpoint, provider key or automatic publication was added.

See `src/lib/media/location-assets.json`, `transport-assets.json`, `app-asset-index.json`, `locationMedia.ts`, `appMedia.ts`, and `docs/review/app-location-photo-plan.json`. The central Media Sentinel now checks every added licensed category and exact-location file without removing existing assertions or exclusions.

## Verification

| Check | Result |
| --- | --- |
| Node regression suite | 1,294 passed; no failures/skips |
| Offline enrichment Python tests | 7 passed; default location planning makes zero network requests |
| TypeScript and scoped lint | Passed |
| Responsive app renders | 72 passed: 9 routes × 4 widths × Day/Night; no client exceptions |
| Home pixel/interaction checks | 6 passed, including 320/390/1440 widths, original blue Day/gold Night buttons, readable pills, one active tab, matching controls and bottom clearance |
| Slow-hydration filter checks | 4 passed: delayed client scripts at 390/1440px, Day/Night; the City sheet opens and preserves Thane |
| Geo/workflow checks | 22 passed; CF ingress, explicit city/country, unknown/ambiguous location, mission dates, exact hotel handoff, resume and source-price preview |
| Existing supplier widget/flight journey | 4 passed: 390/1440px × Day/Night; original tracking/single-frame assertions retained, zero supplier frames before opening More travel options |
| Exact venue-photo checks | 22 passed: all 11 venues × Day/Night at 390px; actual local venue first and all 11 distinct photos load |
| Marketplace rendering | 44 Day/Night renders passed; local supplier network isolated |
| Static Media Sentinel | 48 licensed files audited; zero errors |
| Strict Link Sentinel | Zero unresolved findings; no baseline additions |
| Supabase Sentinel | Zero violations against the recorded main SHA |
| Cloudflare adapter build | Passed using the existing two Edge→Node release adaptations in a disposable build copy |
| Worker package dry-run | Passed: 21,634.26 KiB raw / 4,769.16 KiB gzip. Static photos are assets, not embedded Worker data. No upload/deploy |
| Local workerd exercise | App, locally selected stadium route and two exact WebPs returned HTTP 200; image bytes match recorded SHA-256 |

A production-only hotel hydration defect was reproduced when navigating to a selected-city hotel URL: a force-static shell initially rendered URL-dependent UI with empty build-time parameters. The app now reuses its existing client-ready booking wrapper and applies nearby URL intent after a matching initial render. The hotel SDK, static-shell/cache/Worker contracts, explicit directory behavior and booking targets remain unchanged. The fresh production-bundle workflow run reports zero hydration errors.

The broad public-site media browser run exercised 68 combinations and has **12 local external-image failures**: Chromium reports `ERR_CERT_AUTHORITY_INVALID` on unchanged public `/transfers` and `/cruises` Wikimedia images, and isolated `/tours` fixture image URLs have no live resource. Direct verified HTTPS source probes returned 200. These are recorded as failures, not waived or counted green. No TLS relaxation, fake image substitution, route omission or baseline exception was added. Exact-head GitHub Chromium checks remain required before owner merge/release.

## Fresh screenshots

All images below are new 390px captures from the reviewed source. Read-only catalogue/supplier fixtures test UI and URL integrity; they are not evidence of live inventory, confirmed prices or a production deployment.

| Screen | Day | Night |
| --- | --- | --- |
| Kolkata app Home | [Day](../reviews/pwa-264/home-day-390.png) | [Night](../reviews/pwa-264/home-night-390.png) |
| Eden Gardens + city gallery | [Day](../reviews/pwa-264/gallery-day-390.png) | [Night](../reviews/pwa-264/gallery-night-390.png) |
| Melbourne app Home | [Day](../reviews/pwa-264/home-melbourne-day-390.png) | [Night](../reviews/pwa-264/home-melbourne-night-390.png) |
| Actual MCG + Melbourne gallery | [Day](../reviews/pwa-264/gallery-melbourne-day-390.png) | [Night](../reviews/pwa-264/gallery-melbourne-night-390.png) |
| Local stadium UI | [Eden Gardens](../reviews/pwa-264/eden-gardens-day-390.png) | [MCG](../reviews/pwa-264/melbourne-cricket-ground-night-390.png) |

[Connected mission](../reviews/pwa-264/mission-kolkata-day-390.png) · [Source product preview](../reviews/pwa-264/supplier-preview-day-390.png) · [Machine-readable checks](../reviews/pwa-264/verification.json).

Production smoke belongs to the existing owner-approved one-shot release after all required exact-head CI gates pass. Production is unchanged by this review.

## CI base-transition finding

The first push arrived while PR #264 still targeted `infra/cloudflare-preflight-20261125`, triggering its legacy Global navigation handoff workflow. Its `transport-https` job failed on revision `72e959bf`: it expected a context-free `/go/transport` to go directly to the supplier, but production correctly returned 307 to `/transport` and then HTTP 200. Supplier TLS and the independent White Label HTTPS probe both passed.

Current main deliberately implements the first-party planner for requests without travel context; its existing guarded release workflow (`cloudflare-pr284-release.yml`, live booking smoke) already asserts that exact 307/no-store/planner behavior separately from the supplier TLS probe. The legacy workflow is filtered to the old integration base. No transport redirect, transport assertion, workflow or security rule was altered to force that job green. Following retargeting to main, a documentation-only refresh requests the applicable main-base checks on a new exact review head. All implementation, assets and local test/build evidence remain the same as source revision `72e959bf`.

[Recorded legacy run](https://github.com/p13780811-debug/GTH-tour-travels-booking/actions/runs/47278394695). The owner must use the latest head's applicable checks, not an earlier run or a stale certification.

The package planner browser job exposed a second obsolete assertion: it required a `return_date` query field, while current TASK-01 routing uses the approved compact Aviasales path. The browser assertion now checks HTTPS, the exact supplier host, departure/arrival airport codes, both calendar dates and passenger count in that path. No booking-link implementation changed; the check is more specific than the retired parameter-only assertion. Its private supplier API blocking, hotel/tour/pickup handoff checks, image decoding and overflow assertions are retained.

The main-base CI run on `21a41999` completed 17 checks successfully with three justified skips (optional preview/repair/authorized ingestion) and identified one mobile-interaction failure. The filter trigger was visible before client hydration and an early tap could be dropped on a slow runner/device. `AppFiltersPanel` now uses the existing centralized client-ready signal and stays disabled until its handler is usable, preserving the same native sheet, GET form, values and search behavior. No check was removed or relaxed. The final head's CI and packaging totals are recorded on PR #264 after this correction.

The next CI run on `c5434ae5` exposed two remaining test assumptions. The compact Home intentionally has one command search and the full flight form remains on `/app/flights`; its browser check now exercises that real customer journey, exact tracking and original form fields. The original supplier widget is retained under **More travel options**, mounted only after the section opens so a closed section cannot initiate supplier iframe traffic. The theme fixture writes only to the top-level document, avoiding a test-injected localStorage error inside a cross-origin sandbox. All real page-error assertions remain.

The cross-pillar journey now waits for the existing app/site boundary document reload before its next navigation; RootLayout and affiliate script-selection behavior are untouched. These are assertions of current approved behavior, with no workflow, baseline or runtime booking-contract relaxation. Local regression, responsive and supplier-widget checks were rerun on the final source.
