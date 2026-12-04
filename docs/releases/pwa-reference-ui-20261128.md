# GTH PRO PWA reference UI — 28 November 2026

Historical draft. The current scope, engineering baseline, validation and owner-merge instructions are recorded in [the 3 December release report](pwa-superapp-ui-20261203.md).

Target: the existing Cloudflare application, based on `infra/cloudflare-preflight-20261125` at `edd6d65`. PRs #268 and #269 are already ancestors of this baseline. This release does not target the older Vercel/main application.

## Result

- A compact Home with a single-row heading, one guided-search composer, three swipeable destination photographs and four primary service shortcuts. Experiences, tickets, packages and transport remain directly accessible.
- Shared compact headers, destination/property grids and procurement notice lists reuse the existing catalogue, record details, search filters, pagination, source attribution and saved research.
- Every PWA route has the same connected-services footer. Its ten links remain inside `/app`; prefetch is disabled to avoid speculative backend reads. Existing supplier handoffs remain explicit.
- Tickets and Stadiums now have native matchday discovery instead of a generic website gateway: three swipeable MCG/Wankhede/Tokyo cards, four connected travel actions, local filtering across the existing eleven venues, seats/transit guidance and exact reviewed products. The existing worldwide event-source explorer keeps venue links inside the app. Unknown or repeated venue parameters return 404 instead of opening an unrelated venue.
- The header's duplicate Search and Research icons are replaced with working currency/language preferences. Saved research remains available through record Save actions, Home shortcuts and the shared footer.

## Global styling

`src/app/globals.css` is unchanged, byte for byte. No app stylesheet, custom palette, CSS module, inline style, shadow override or fixed dark hero was added. Components use existing global classes/tokens and the project's Tailwind layout utilities.

Currency and language controls use the same `gth-glass` control as the existing ThemeToggle. Native selects preserve keyboard and mobile picker behavior. Browser checks compare their actual computed shadows and radius with the existing toggle in both themes. The original global primary button changes from blue/white in day mode to gold/black in night mode.

## Preferences and existing booking workflows

- Currency options reuse the existing nine hotel-supported currencies: INR, USD, EUR, GBP, AED, SGD, AUD, CAD and JPY. No currency-reference or exchange-rate request is added by the picker.
- Device-local preferences use a separate `gth.app.display.v1` key and validated values. Existing favourites and research storage are not reset. Storage-disabled browsers retain preferences for the current document.
- English, Hindi, Bengali and Spanish localize common app navigation, Home labels and recognized marketplace headings. The document language updates. Source listing text, legal text and supplier interfaces retain their existing languages; the picker describes this as navigation language.
- Hotel search, Home hotel cards and nearby hotel handoffs receive the selected currency. The existing SDK/White Label continues to own hotel identity, dates, occupancy, rates and checkout.
- The trip planner shares the same currency preference in both directions. Currency changes preserve trip inputs and clear calculated plans/old monetary estimates; no unsupported exchange conversion is implied. Website users retain the existing default behavior through optional component props.
- Flight supplier configuration is preserved; no undocumented supplier currency/language setting is invented.

## Load and boundaries

The pickers and navigation translations add no API endpoint, FX request or translation request. Existing supplier widgets can reload after a deliberate currency change. Nearby hotel cards reuse the existing bounded, cached hotel-content endpoint and mount near the viewport. No new paid Places, Price Index, flight, FX or translation API is introduced. Existing Cloudflare ingress, caches, read budgets, database permissions, secrets and service-worker behavior are unchanged.

Home's three city photographs use bundled 420×280 WebP thumbnails (about 56 KiB combined) instead of requesting runtime transformations of the original approximately 5 MiB JPEGs. These are deterministic size/format derivatives of the existing Tokyo/Mumbai/London assets, made with the locked Sharp dependency, cover fit and WebP quality 76. Original photographs remain unchanged. The app requests the small static files directly; no new image service or paid transformation is needed.

The public `/` and `/mega-aggregator` routes remain independent of the PWA. Existing PWA noindex, install identity and network-first page freshness are preserved. The research/privacy and supplier booking engines are reused, not rebuilt.

Public Tickets/Stadiums pages retain the original image-bearing shared hero; compact headings are an explicit app-only option. Matchday illustrations are bundled assets, visibly labelled, and bypass image transformation. No fictitious stadium count, live ticket stock, rating or price is displayed. Filtering and opening venue guides add no API/database request; calendar and seller links require an explicit user action. Other existing website-only service gateways continue to disclose that they open separately.

## Verification

- TypeScript and scoped ESLint checks pass.
- Full existing regression suite plus preference validation/translation tests: **1,146 passed**.
- Browser viewport/theme matrix: **54 page renders passed**, covering Home, Destinations, Property, Tenders, Packages, Hotels, Flights, Tickets and Stadiums at 320/390/768px, day/night. Checks include overflow, navigation, search routing, favourites, saved research, filters, shared interlinks, hotel-content reveal/handoff, all eleven venues, matching-city hotel links and app-native event-directory navigation. Venue images are revealed and decoded before checking them.
- Separate browser preference checks pass: persistence, Spanish navigation/document language, USD White Label fallback handoff and bidirectional planner currency sync.
- Floating controls' computed shadow matches the existing theme toggle in day/night.
- Existing Cloudflare OpenNext build and Wrangler upload-free dry run pass in an isolated checkout. Next generates 281 static routes; the PWA retains its existing route behavior. The bundle is approximately 19 MiB raw, below the existing approved uncompressed limit. No Worker was uploaded and no resource was created.

Browser catalogue records and hotel responses used isolated local fixtures; supplier network requests were intentionally blocked. This verifies UI/route integration, not live supplier availability or payment completion. The compatibility build uses the migration workflow's two disposable Edge-to-Node adaptations and a local font fixture because Google Fonts is blocked in this environment. Those build adaptations/font fixtures are not repository or deployment changes.

## Publication

Review branch: `feat/pwa-reference-ui-20261128`, based on the Cloudflare integration branch rather than Vercel/main. Owner authorization to merge and deploy is recorded in the conversation. No production deployment, DNS, database, secret or billing change has been made by this UI task.

Release is not verified: the pre-existing [protected staging run 46072589070](https://github.com/p13780811-debug/GTH-tour-travels-booking/actions/runs/46072589070), before these UI changes, failed at “Authenticated route audit after protected redeployment.” Its cause must be established and the existing runtime gates must pass before publication. The workspace currently also blocks `api.github.com` and the live site at its outbound proxy; Git HTTPS and public GitHub HTML work. No old SHA-pinned release gate, Access policy or production protection was bypassed. The existing public app URL is not evidence that this branch has been deployed.
