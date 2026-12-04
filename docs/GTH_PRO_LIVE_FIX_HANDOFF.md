# GTH PRO: live release handoff

**Goal:** Make public Destinations photo-first and globally useful, make the mobile app easy to tap and read, and show supplier results for the right town. Build and test on the existing repository and Cloudflare deployment. Do not present draft, CI, or preview as live.

## Latest checkpoint

- PR #299: protected preview run [47412712172](https://github.com/p13780811-debug/GTH-tour-travels-booking/actions/runs/47412712172) verified all 11 distinct photos, explicit A–Z and Goa search at 390px and 1440px. The wider gate still caught an outdated App Home marker, and code CI caught missing loading semantics. Corrected candidate `aadbd283df11a0d62dbcc4cf193e966d852467a4` restores loading status and verifies the current PR264 App Home markers without removing navigation or route checks; fresh protected preview and CI are required.
- PR #297: all 9 observed workflows passed on `b4e97bc3ace2ae022b7f6948ceb1fd21519b85b8`. Not live.
- PR #298: integrated lodging and experience locality flow; strict Link Sentinel flagged an unreviewed direct Klook constructor. Fixed through the established approved experience route adapter at `335139024d324699b245ce5588d9fce447327aae`, preserving existing links; exact-head CI must be green.
- None of these fixes were verified live as of this checkpoint.

## Fix in this order

### 1. Destinations: remove A–Z as the default (highest priority)

- Candidate: [PR #299](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/299). Product commit `ca46564c887a87ace050845bab31d5c48cf01812` had 27 focused tests and a local Next.js HTTP smoke pass; protected release controls were added separately. Recheck current head and CI, not just the historical green commit.
- Bare `/destinations` should show globally popular editorial selections from multiple regions first: London, Tokyo, New York, Paris, Dubai, Singapore, Mumbai, Bali, Maldives, Kolkata and Goa. This is a curated selection, not a claim of a measured global ranking.
- Use distinct, properly credited, exact-location source images. Verify correct crops, crisp images, asset loads, legible overlay text and no horizontal page overflow on narrow phones and on desktop. No placeholder or invented real-city photo.
- Keep whole-catalogue city/country search, filters and an explicit A–Z browse mode with working pagination. Keep canonical URLs and existing detail pages. Verify defaults, explicit sorting, and an actual search on the protected preview and again on public production.

### 2. Mobile bottom bar: plane icon must open Flights

- Candidate: [PR #297](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/297). PR #264's plane icon was labelled Travel and linked to Hotels. Change only the shortcut's label/destination to Flights and `/app/flights`. Keep the existing Hotels link.
- On a phone viewport, actually tap the bottom-bar Flights icon and assert the Flights page loads, not Hotels. Deploy only after exact candidate tests and protected rollout checks.

### 3. Nearby stays, tours and activities: preserve location and apply clear fallbacks

- Candidate: [PR #298](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/298). Includes town/metro/country hotel ordering and the integrated supplier Tours & Activities changes. The supplier-focused branch had 5 passing focused tests; re-run against the integrated head.
- Location precedence: explicit selected city first, otherwise trusted and approximate connection location. Make the source clear; do not call IP geolocation exact GPS. Keep manual correction available.
- Order: exact town and country → verified nearby/parent city in that country → clearly labelled country-wide options. Never present country inventory as local. Do not guess a metro from an arbitrary city name or infer one from country only. The verified first mapping is Bhatpara, India → Kolkata; extend using trustworthy geographic mappings for other towns.
- **Verify the location before testing a metro fallback.** Check a fresh `/app` request without manually selected city/country and compare the connection-based city shown by the live app with the user's expected location. Test manual override and unknown location separately. Never treat a fixture or the mere appearance of “Bhatpara” as proof that the real phone was correctly located. Do not collect raw IP, GPS, or exact address. If Bhatpara is wrong or unverified, report that first; Kolkata is conditional, not a required result for the real device.
- Reproduce: Bhatpara with actual local supplier cards stays local. If its local search finds none, show **Stays in nearby Kolkata**, not Mumbai. If Kolkata also has no matches, show **Other stays in India · country-wide**. Supplier error, missing contract or timeout is not proof that dates are sold out.
- For Hotels use existing Nuitée cards and official hotel search. Offer HopeGoo only through supported configured integration and label it honestly when it requires selecting destination on the supplier side. For Tours/Activities use real local supplier records, then verified Kolkata/country Klook handoffs if card data is unavailable. Never present a deep link as a price, listing or live availability. Preserve dates, party and currency where provider contract supports them; otherwise preserve context first-party and explain what the provider needs.
- Verify with real read-only supplier paths and isolated fixtures for exact town, empty local, empty metro, supplier failure, wrong-country names, manually changed city and no known metro. Check actual phone layout; do not place bookings or perform production writes.

### 4. Mobile /app: make the first screen usable and premium

- Isolated visual candidate: branch `work/app-home-touch-visuals-20261204`, commit `3822505bfeab5d2d376819dc21926891037568ca`. Local 26 focused tests, TypeScript, scoped lint and 320/390/430px Chromium passed on that branch. Integrate carefully and re-test.
- One prominent search box, then large distinct shortcuts for Flights, Hotels, Tours and Activities. Prefer generous touch targets, clear hierarchy, readable type and appropriately cropped, distinct, verified images. Keep working supplier content, search filters, theme, currency and language controls. Verify light/dark views, real taps, no overlap, no side-scroll on the full screen, and preservation of city context.
- Acceptance also covers image attribution, visibility and natural dimensions before calling the visual quality complete. The same photo must not appear twice on one page.

### 5. Growth release and TASK-08 live acceptance

- [PR #296](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/296) covers main homepage, match-day, NRI and tender improvements. It was not live when this handoff was written. Its protected preview reached an internal fallback rather than the expected supplier on the London–Edinburgh train check. Fix or prove valid configured provider routing; do not fabricate configuration or weaken the existing requirement.
- [PR #292](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/292) covers TASK-08. It includes exact reviewed photos for the four Guides targets, and verified photos for 12 of the old 18 default A–Z cities. Changing the product default does not retroactively pass the old test: replace the default-path expectation with the verified Featured path, keep explicit directory and guide checks, and track any remaining full A–Z photo coverage separately. Never substitute wrong-city or repeated visuals. Reconcile overlaps with the newer Destinations change before release.
- Do not start TASK-09 through TASK-14 unless the owner explicitly reopens them.

## Flight comparison (separate from the Flights shortcut)
- Draft [PR #300](https://github.com/p13780811-debug/GTH-tour-travels-booking/pull/300), head `3e0dc240631ffe6086f45e46f01174d959b46639`: both page surfaces added with working Aviasales preserved, verified eligible 12Go route options and labelled Nuitée hosted handoff. Four focused tests passed; not published. Direct Nuitée fare access and usage costs are unverified for this account; do not enable an unbounded rates integration.
- On `/flights` and `/app/flights`, search once, then compare Aviasales, Nuitée and 12Go. Klook is out of flight comparison; keep its existing experiences use. Preserve route, dates, passengers and currency where the partner supports it; tab switches never reset the search. Keep the working Aviasales direct flow.
- Verify each partner: Aviasales widget and results, Nuitée hosted Flights and actual Rates API access, and the route-specific 12Go flight contracts.
- Compare only real totals for the same itinerary, cabin/fare, baggage, people, currency and fees. If a partner is handoff-only, say “Check price on partner” and don't rank a guessed fare. Providers confirm final prices. No paid API enablement, bookings or prebooking.
- If the exact search yields no confirmed fare, preserve the itinerary and offer concrete alternatives: a verified prefilled partner, flexible dates, nearby airports, or another mode when relevant. Clearly disclose any changed dates or airport before the user chooses; never substitute silently. Track useful-result rate and search-to-next-step completion without logging personal itinerary data unnecessarily.
- Verify web and phone, one-way and return, preserved selections, actionable no-fare states and supported partner pages independently.

## Shared booking options on Hotels and Transport
- Hotels: keep Nuitée's verified hotel listings and branded booking engine, offer Klook using only exact verified hotel deep links, and offer HopeGoo where the configured market and actual handoff support it. A generic landing is labelled as supplier search, not a pre-filled city or listing.
- Transport: keep 12Go primary where supported; supplement it with matching Bookaway and Klook options for the actual bus, train, ferry or transfer route each supports. Do not replace working 12Go links, invent routes, or show an affiliate homepage as if it were an itinerary.
- Use one first-party search and preserve all supported context across choices: hotel city/property, dates, rooms and guests; transport endpoints, mode, date and passengers. When a partner cannot accept a field, keep it visible in GTH PRO and explicitly label what needs confirmation. Prefer useful verified alternatives over empty results but never guess availability or silently change geography.
- Present result cards and controls as GTH PRO with descriptive options such as “Check availability” or “Compare another option,” not partner names or logos by default. Disclose who handles booking at handoff, and preserve all mandatory branding, attribution (including existing 12Go attribution wherever required), and affiliate disclosure. A deep link alone is not a listing or live price.
- Test official links, API/white-label/deep-link behavior, exact itinerary, unavailable-route guidance, clear price disclosures, and phone as well as desktop. Preserve existing partner contracts and no extra spend.

## Destination pages: category cards and service-area handoffs
- Design for 3–6 meaningful categories when supported, e.g. guided tours, audio tours, attractions, day trips, stays and transport. Use a reviewed, exact local or real supplier image, a concise description and a useful CTA. A price is optional; publish it only when the source and its terms support the display. Never pad the category count with nonexistent inventory, recycled photos or generic links posing as local products.
- For Tours and Activities, prefer real WeGoTrip catalogue items for the exact city and country. If the city lacks those items, use an existing verified exact Klook or GetYourGuide destination handoff. Cards for a handoff link should be labelled as category discovery, not specific tours or confirmed availability. Use the reviewable central affiliate/route adapters, not scattered unvalidated URLs.
- Keep every destination useful: if an exact supplier destination is unsupported, show a verified nearby main-town option (named explicitly) or a same-country discovery handoff. If the mapping or source is not verified, provide a prominent city chooser or real editorial guide instead of guessing, mislabelling a route, or leaving a blank section. Verify correct city/country, supported dates/party transfer and no surprise re-search wherever a provider supports prefilling.
- Separate no service (normal verified result, exercise fallback), supplier failures (retry/status and verified alternative), and invalid links or wrong geographic identity (release failure). Prioritize a user journey with real coverage over a forced number of cards.
- For Tender upstream timeouts, deterministic release tests simulate the outage and require a useful failure state, last verified records with their timestamp if available, and retry. Monitor live source health separately; a transient supplier timeout alone must not block an unrelated release, but broken app behavior must.

## Guides photo acceptance
- Public `/guides` showed the same Wikimedia asset in multiple slots (Paris Tuileries panorama, Mumbai Gateway skyline, and Goa beach); the current photo PR was not live at that check. Reproduce on phone and desktop and keep evidence of the city, card slot, original image identity and source.
- Require exact identity (city + country, with a category/landmark fit) for every card. Ten London or New York slots should use ten distinct approved real originals when that many are available; no same image at a different crop, no wrong-city fallback and no across-rail re-use on the same rendered page. Do not display filler media just to keep a count.
- Build the pool offline from verified Wikimedia/Wikipedia and existing Pexels access where commercial rights, accurate city, dimensions and attribution are established. Compress reviewed WebPs, retain original source IDs/hashes, credit/license and crop notes, and use existing authorized storage without new spend. Do not use live external image API calls during page render. Re-test all strict TASK08 target cities and whole-page duplicate identities.

## Play Store-inspired promotions on mobile
- Place a premium near-full-width horizontal rail below Home search and top shortcuts, not between the user and their search. Use rounded, swipe-snapping cards with a sliver of the next card, distinct high-resolution reviewed photos, clean text and one strong action. Keep three to five active cards, not a page of ads or an interruptive popup; default to user-controlled movement and respect reduced motion.
- Use real promotions where verified, or clearly labelled evergreen partner journeys. Use GTH PRO branding, label promotional placement clearly and reserve provider identity for handoff except for mandatory attribution. Do not invent rates, discounts, or demand signals.
- Architecture: one typed promotion registry (campaign ID, eligible vertical/slot, geography and context, priority, active window, verified media/credit, approved CTA and disclosure) plus one deterministic selector and one presentation component. Place it once per appropriate shared layout/template, not in each generated destination page. Adding a validated campaign should require one registry entry, with centralized tests and expiry. No global ad injection into private or irrelevant pages, no reimplementation of protected affiliate routing, no per-request campaign lookups or new infrastructure.
- Reuse the module on Flights, Hotels and Transport, not just Home. Rank by page and itinerary tags: Flights shows flight options first plus appropriate arrival transfers, arrival-city stays, or eligible disruption-assistance entry; Hotels shows stay options first; Transport shows matching modes/routes. Cross-sell only when relevant to the current route or destination. Link each approved in-house/affiliate campaign to its actual supported entry (e.g. Travelpayouts, Nuitée, HopeGoo, 12Go), without publishing generic partner names on cards unless required, inventing a promotion, or asserting flight compensation eligibility. No image repeats on a rendered page.
- Keep search context on every supported CTA and test cropping, image loading/weight, touch and keyboard navigation, contrast, small screens, availability expiry, disclosure and actual destination handoffs. No new paid ad platform or third-party tracking required.

## Engineering verification is not the same as a user-flow pass

- TASK-01 through TASK-06 and TASK-03A have merged release and post-deployment evidence. TASK-07 has merged PR #291 and [scheduled live evidence](https://github.com/p13780811-debug/GTH-tour-travels-booking/actions/runs/47282018580): 20 public routes passed and all four anonymous private-boundary checks were denied with no-store. Keep those checks.
- Add real user-facing assertions alongside them. An HTTP 200 or valid link does not prove a plane icon opens Flights; correct image licensing does not prove the same image is not repeated; valid country data does not prove a hotel was shown under the right locality.
- Automate route, photo and context verification on exact releases so the owner does not have to manually test pages. When supplier data is missing, preserve a useful route and label the fallback instead of paging the owner for ordinary no-coverage cases.

## Release checklist

1. Run exact-head CI, scoped browser checks at phone and desktop widths, and owner-protected preview. Share the verified owner preview before merge. Do not let concurrent candidates overwrite the shared preview during acceptance.
2. Keep global CSS/tokens and root layout protected, supplier contracts intact, and no production database writes, DNS/binding changes or extra paid services. Do not expose keys or use placeholder inventory.
3. Verify the exact merged application tree and guarded Cloudflare rollout with rollback protection. On the public site confirm the active version before and after real browser/HTTP checks, including the changed entry point and links.
4. Update the handoff/PR with exact evidence. Report only what is verified live and distinguish anything still open.
