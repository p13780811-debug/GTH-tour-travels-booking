# GTH PRO — existing app PR #264

This review supersedes the earlier screenshots and old integration-branch baseline. The app branch inherits current `main` at `cc5bcffb2e6c347392639a24c2a49714f0dbb4a5`, including TASK-01 through TASK-07 and the latest native Tender correction. The existing PR is the review target; the owner controls merge and the existing guarded one-shot release. No production deployment is performed by this work.

## Existing engineering retained

- The public homepage, `/mega-aggregator` presentation, RootLayout, `globals.css`, security, caches, Worker routing, database/schema, secrets and hosting configuration are unchanged relative to current main.
- Original hotel SDK and static hotel booking shell, explicit destination selection, occupancy/dates, primary/alternative flights, supplier product identities, approved affiliate links and final booking handoffs remain in their established components.
- Source-qualified destination identities, anonymous read shields, bounded country caches, registry enquiries, tender publication filters, research desk, device saves, service preferences, SEO/canonicals, and existing mobile routes remain intact.
- The website retains its current seven-item navigation. The installed app uses its existing five destinations, with exactly one current tab.

## App changes and review files

| Area | What changes | Files and preserved dependencies |
| --- | --- | --- |
| Home and global controls | Compact photographic banner, floating single command search, matching hairline theme/currency/language controls, uniform essential cards, readable scrolling pills, safe bottom clearance; original supplier widget available on demand under More travel options | `src/app/app/page.tsx`; `MobileAppHeader`, `AppHomeHero`, `AppCommandSearch`, `AppDisplayPicker`, `AppBottomNav`, `AppSheet`, `LuxuryMarketplace`; existing global tokens and original blue Day / gold Night button palette |
| Local discovery | Trusted Cloudflare country/city first, selected area takes precedence; a country-only or unknown visitor never becomes a fixed MCG/Mumbai mission | `src/lib/mobile/home-audience.ts`, `app-area.ts`; `AppHomeDiscovery`, `AppDestinationRail`; same bounded destination reader/cache, no new per-card DB request |
| Connected planning | Existing independent travel services in a native preview sheet; optional dates/party, airport identity, approximate venue distance only when source coordinates exist | `AppExperienceProvider`, `AppMissionContent`, `AppMissionRestore`, `AppJourneyStrip`; `mission-planning.ts`, `mission-draft.ts`; exact established hotel/product handoffs |
| Personal continuation | Contextual prompt chips, local greeting, crisp SVG wordmark, private resume and expiring mission draft | `AppContinuation`, `AppSmartIntents`, `AppMonogram`, `AppServiceUsage`; bounded local storage, no account/payment data, invented FX or stored supplier quote |
| Stadiums/events | All 11 venues use actual venue photos; local venue/country first; no automatic unrelated global selection. Exact venue/calendar/ticket types and invalid-ID rejection retained | `AppMatchday.tsx`, `src/app/app/services/[id]/page.tsx`; existing stadium catalogue, official sources and affiliate factory |
| Records and specialist services | Correct subject photos; source property/hotel/tour images retained; honest image-unavailable state instead of unrelated stock/AI. New photos have collapsed attribution | `MobileDiscoveryRail`, `AppRecordPhoto`, `AppPhotoCard`, `AppSupplierExperienceCard`, `AppJourneyCards`, `AppPromoCarousel`, app detail routes; existing filters, paging, saves and supplier URLs |

All visual values use the existing central CSS tokens/primitives. No new stylesheet, inline theme styles, animation library, palette or runtime image optimizer is added. Original public presentation is protected; app category media is explicitly opt-in in the existing central factory.

## Real photography

The media implementation extends TASK-02, rather than creating a second resolver. `src/lib/media/appMedia.ts` uses `mediaFactory.ts`; `locationMedia.ts` checks reviewed entity/country identity. `location-assets.json` contains **29 reviewed photographs: 11 venue photos and 18 photos for 17 city/destination identities**. A separate Louvre banner keeps the destination header and Paris card on different source images. Five reviewed category photographs cover property, procurement construction, hotels, guided tours and travel protection; these are category banners, never claimed as exact available inventory.

Every new asset is a static 960×540 WebP, no larger than 350 KB, with original Commons file page, author, license, adaptation notice, source entity, SHA-256 and Git blob identity. Source credits are available beside the relevant app content. All 11 stadium/circuit images were visually reviewed; city skylines cannot substitute for a venue. Accra and Cape Town receive independently reviewed correct photos.

The existing offline enrichment script gains a bounded location plan and exact-entity Commons alternatives. It uses an existing server-only `PEXELS_API_KEY` only as an explicitly invoked fallback and requires location text plus independent review. **No Pexels request was made for this review; no workspace key was configured.** Candidates never publish themselves. No runtime photo search, Places/Price Index, rate polling, booking/payment call, upload or database migration is introduced.

Existing city derivatives retain the original central asset identity, so filenames/crops cannot conceal repeated photographs. Page sessions reserve source identities; exhausted or missing exact subject imagery stays text-only. Remaining legacy assets are not relabeled as supplier-verified photography.

## Verification and release disposition

Fresh validation and screenshot evidence are recorded in `docs/review/app-real-photography-20261204.md`. Screenshots use local read-only catalogue/supplier fixtures: they demonstrate rendering and interactions, not live inventory, prices, production smoke or Google indexing.

Required release gates remain exact-head CI, Worker bundle/runtime checks and the existing guarded live smoke. No CI baseline, security rule, paid feature or DB policy is relaxed. Do not merge/release while required checks are failing or pending. This PR does not certify a production deployment or replace the existing one-shot deployment workflow.
