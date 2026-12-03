# GTH PRO — existing super-app redesign

Review target: existing app PR #264, into `infra/cloudflare-preflight-20261125`. The implementation incorporates the current Cloudflare integration baseline `5d93afa` and the previously merged app work. The owner will merge. This change does not deploy production.

## What changes, and what is reused

| Area | Existing functions preserved | UI difference and exact files | Dependencies and regression proof |
| --- | --- | --- | --- |
| Global app shell | Existing theme, brand motion logo, saved research, install identity and independent public website | Hairline preference controls; exactly one active mobile destination; desktop section links. `src/components/mobile/MobileAppHeader.tsx`, `AppBottomNav.tsx`, `AppDisplayPicker.tsx`, `AppSheet.tsx`; `src/components/MobileNav.tsx`; `src/app/app/layout.tsx` | Native modal focus containment, Escape, focus return and safe-area spacing. Website navigation retains its existing six links. App shell uses existing global tokens and tabular numerals. |
| Command Home | Existing validated `/app/search` router and existing booking/search engines | One service-aware search docked across a cinematic static hero, a native destination gallery and uniform service shortcuts. `src/components/mobile/AppHomeHero.tsx`, `AppCommandSearch.tsx`, `LuxuryMarketplace.tsx`; `src/app/app/page.tsx`; `src/app/mega-aggregator/EcosystemUnifiedSearch.tsx` | Category buttons change the submitted category. Transport opens its established tool. Hotel dates, occupancy and flight route selection remain in their established forms. No generative, translation or FX API is called. |
| Discovery and filters | Existing anonymous catalogue readers, publication filters, sorting, pagination and saves | Photo-first 16:10 cards, bounded title/metadata lines, source-aware tender notices and a reusable filter sheet. `src/components/mobile/MobileDiscoveryRail.tsx`, `AppFiltersPanel.tsx`; `src/app/app/[section]/page.tsx`; `src/app/app/loading.tsx` | Filter inputs stay associated with their original GET form even when the sheet closes. No replacement query engine. Skeletons use reduced-motion-aware CSS. Missing listing photographs never become fabricated listing photos. |
| Connected destinations | Existing destination identity, hotel destination matching, airport mapping and trip planner | Stay–Fly–Move–Explore strip. `src/components/mobile/AppJourneyStrip.tsx`; `src/app/app/[section]/[id]/page.tsx` | City/country stay context is retained. Only existing airport mappings are used. Pickup details are selected in the transport tool. A city guide is not proof of room availability. |
| Stadiums and events | Existing eleven-venue catalogue, official calendars, seating/transit guidance and reviewed affiliate products | Native MCG/Wankhede/Tokyo hubs, local filtering and connected trip actions. `src/components/mobile/AppMatchday.tsx`; `src/app/app/services/[id]/page.tsx`; `src/app/tickets/WorldwideTicketExplorer.tsx`; `src/lib/mobile/universal-search.ts` | Known venue searches retain the exact venue inside the app. Unknown or repeated venue parameters return 404. Official calendars, venue tours and event admission stay distinct. Existing product URL validation/tracking is reused. |
| Hotels, flights, packages | Existing supplier search, dates, occupancy, hotel identity, flight results and independent booking handoffs | Distinct compact photo headers; currency-aware wrappers around existing components. `src/app/app/hotels/page.tsx`, `flights/page.tsx`, `packages/page.tsx`; `src/components/mobile/AppHotelBooking.tsx`, `AppHotelList.tsx`, `AppHotelDiscovery.tsx`, `AppPackagePlanner.tsx`; `src/components/travel/TravelPackagePlanner.tsx` | No supplier booking component or API is rebuilt. Explicit currency changes update existing hotel handoffs and clear obsolete planner amounts instead of inventing FX conversions. Cached hotel content remains lazy. |
| Interlinking | Existing source pages and website-only specialist tools | One shared ten-service footer on every app route. `src/components/mobile/AppConnectedServices.tsx` | New links disable speculative prefetch. Website-only gateways continue to disclose their external handoff. Existing supplier buttons use neutral action labels. |

## Global CSS and media discipline

`src/app/globals.css` remains byte-for-byte identical to the integration baseline. No palette, CSS module, stylesheet, inline visual style or hardcoded black/white theme is introduced. Existing `gth-glass`, button primitives, `--bg`, `--card`, `--border`, `--text`, `--text-soft`, `--gold` and the registered heading font drive the app. Main spacing uses the existing layout utilities; supplier form geometry is preserved. Following the owner’s final clarification, primary buttons keep their original centralized palette: blue in Day mode and gold in Night mode. No `--btn-bg`, `--btn-text` or theme-palette override is introduced. `src/lib/mobile/presentation.ts` only composes existing primitives and token-based hairline/focus utilities for the app controls.

`scripts/prepare-app-imagery.mjs` generates deterministic WebP derivatives from existing local photography. `src/lib/mobile/editorial-media.ts` maps the nine specialist hero images to those bounded static files. Each hero is below 200 KB; three Home thumbnails total approximately 56 KB. Originals remain unchanged, with no external image fetch. Compact app heroes request the static files directly, avoiding a dependency on the separate in-progress Cloudflare image-optimizer hotfix (#278). Its global configuration and engineering scope are unchanged. Existing AI editorial illustrations remain labelled.

No animation library, npm dependency, paid API, cron, database migration, secret, DNS record, Cloudflare product or billing setting is added. New preference state is device-local and separate from favourites/research. The picker translates navigation into the existing four supported languages; source content and supplier checkout retain their supported languages.

Existing draft app links are retained: `/app/travel` opens the single app Home and `/app/venues/[slug]` opens the exact reviewed native stadium guide. Unknown venues return 404. The existing public stadium rail stays separate from the app's destination rail; its venue links and illustrations are preserved. These compatibility pages reuse the existing engines rather than adding a second marketplace or booking flow.

## Verification and limits

Completed local checks: **1,149 Node regression tests passed**, TypeScript passed, and the **72-render viewport/theme matrix passed with zero client errors**. The isolated OpenNext build and upload-free Wrangler dry run passed: **19,414.81 KiB raw / 4,256.52 KiB compressed** (approximately **18.96 MiB / 4.16 MiB**). Global CSS and protected backend/Worker files match the integration baseline. The shared app-journey checks additionally verify website-to-app navigation; CI validates the final PR head.

The verification commands and browser checks are reviewable in the existing tests and `scripts/qa-pwa-reference-design.mjs`. The browser matrix covers nine app routes at 320, 390, 768 and 1440 pixels in day/night: 72 renders, plus actual search, filtering, saved research, currency, modal keyboard/focus, venue navigation and hotel-content handoff interactions. The existing app-journey and marketplace browser checks are retained and updated for the new composition.

Local browser checks use isolated read-only catalogue fixtures and block supplier networks. They establish UI/route contracts, not live room/seat stock, completed payment or a production performance score. No test submits an enquiry, buys a ticket, creates a booking or writes to the production database. The Cloudflare build runs in a disposable checkout with the migration's existing Edge-to-Node adaptations and local font fixtures; these are not release-source changes.

Record both raw and compressed Worker size when reviewing the build. The 5 MiB target must not be described as a verified raw size: the existing full application is approximately 18.96 MiB raw and approximately 4.16 MiB compressed. This UI task preserves its server functionality and the existing release gates.

## Final mobile polish and review captures

The Home hero uses the already bundled `/images/app/hero-destinations-960.webp` directly, with a serif headline, concise proposition and a 24px overlapping search dock. The duplicate decorative search icon is removed. Horizontal rails have complete-width snap items, token-based borders and no clipped drop shadows. The four essential cards each measure 64px high with single-line subtitles. The destination gallery now shows two wider 160px photo cards on mobile, with the third available by native swipe; desktop shows all three. Glass caption panels float inside each photo with city, country and a restrained direction icon. The London crop keeps Big Ben visible. All photos remain the same bounded local WebPs; no carousel library, extra API request or optimizer dependency is added.

The five-tab bar computes a single current destination, removes the competing item top border, and reserves focus outlines for keyboard `:focus-visible`. Home retains 112px plus the bottom safe-area inset of scroll clearance. At 390×844, the complete trust strip ends at y=762 and the bottom navigation starts at y=778: 16px of clear space. Secondary service links start below the first fold with a 24px section gap, rather than leaving partial pills above the sticky navigation. Header control targets remain 44×44 with 1px borders.

`scripts/qa-app-home-polish.mjs` passes six independent Home checks at 320/390/1440px in Day/Night. It verifies docking, equal card heights, full pill labels after scrolling, hairline controls, original centralized button colors, one active tab, no initial focus box, and visible trust content. Gallery checks additionally verify 160px image cards, lower-edge caption positioning, two complete mobile cards, and unclipped city/country labels after swiping. Lint passes for the changed TypeScript and browser scripts. The existing cross-pillar journey runner and the 44-render marketplace image/theme suite also pass locally, retaining their supplier/public-page checks.

Competitor-page access was attempted for Airbnb, Booking and Expedia; all three were blocked by the workspace proxy with CONNECT 403. This report does not claim a current visual audit of those sites. The gallery follows familiar photo-first mobile discovery patterns and was evaluated against GTH PRO’s actual rendered app.

Fresh 390px captures come from the local production build with isolated catalogue data and local font fixtures; they are not screenshots of a production deployment. They show the original blue Day CTAs, existing gold Night CTAs, complete trust row and one active Explore item.

| Day | Night |
| --- | --- |
| ![390px Day Home](../reviews/pwa-264/home-day-390.png) | ![390px Night Home](../reviews/pwa-264/home-night-390.png) |

Swiped gallery views: [Day](../reviews/pwa-264/gallery-day-390.png) · [Night](../reviews/pwa-264/gallery-night-390.png).

## Owner merge and release

1. Review this change and the existing PR checks; merge PR #264 into the Cloudflare integration branch when its required checks are green.
2. Use the existing guarded one-shot Cloudflare release process for the approved source. Merging this UI PR is not evidence of production deployment. Do not replay an old SHA-pinned release workflow for a different source revision.
3. Keep the public homepage, SEO/robots/sitemaps, cache/security boundaries, database permissions and other engineering PRs independent. No production or main-branch push is part of this task.

Unnecessary work deliberately omitted: another theme or app shell, duplicate supplier forms/APIs, fake “verified/live” badges, fabricated unique listing photos, a second SEO/indexing system, replaced database readers, automatic geolocation requests, background rate polling and new write/enquiry workflows.
