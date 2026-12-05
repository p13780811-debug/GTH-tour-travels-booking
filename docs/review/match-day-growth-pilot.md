# GTH PRO Match-day and source-first growth pilot

## Rollout order

1. Wankhede only in the homepage promotion. Confirm the current app deployment, protected Worker preview and live default routes before a separate guarded release.
2. Keep Eden Gardens and Wembley planners ready on their existing venue paths. Promote Eden Gardens after the Mumbai user pilot meets the gate below; promote Wembley after checking GBP, official travel advice and event source behavior again. These are planning pages, not live ticket inventories.
3. Keep Property and Tenders as separate journeys. The NRI calculator does not assume a fee or share entered amounts; the Tender checklist does not submit bids or assert that a notice has no amendment.

## 30-day pilot

- Run five mobile usability sessions with users who consent. Give the same task: find official ticket information for an actual announced event, select the correct BOM terminal, check a stay, and identify how they will return. Do not submit an enquiry, buy tickets or place bookings for the test.
- Pilot gate: at least four of five complete independently, no wrong terminal/city/date/party in any click-through, and no generic provider page advertised as exact results. If an integration cannot carry a field, describe the limitation on the relevant CTA rather than inventing support. A map walking route is not venue gate confirmation.
- Use the existing analytics hook when configured: `match_day_plan_created`, `match_day_plan_shared`, `match_day_booking_link_opened` (venue and service only). Confirm those arrive in a test session before treating reports as available. A click is not a reservation. Count qualified, consented group enquiries separately in the existing private intake; never include private details in client analytics.
- Public acceptance: browse all three venue routes at 390px and desktop; confirm direct links, reload an itinerary shared by URL, confirm hotel parameters and transfer fallback, and exercise same-day and expired travel dates. Check that without source data the NRI/Tender surfaces report the absence instead of substituting listings. Sample initial crawlable snippets and media identity on Destinations and Guides.
- Do not scale SEO inventory based on count alone. Keep unreviewed city cards text-only until an exact, licensed, distinct asset is available. Mark accepted coverage only for pages sampled and actually verified.

## Sources for planner travel guidance

- Wankhede: Mumbai Airport ground transport, Mumbai Cricket Association venue information and the event organizer's schedule. Match-specific gates and ticket policies remain subject to organizer notices.
- Eden Gardens: Airports Authority of India Kolkata taxi information, Metro Railway Esplanade station and Cricket Association of Bengal notices.
- Wembley: Wembley Stadium event calendar and official getting-to-Wembley travel guidance.

No additional paid APIs, live data writes, or changes to supplier contracts, Cloudflare bindings or global CSS are in scope.
