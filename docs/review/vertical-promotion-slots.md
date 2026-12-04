# GTH PRO vertical partner promotions: integration and release gates

The central library chooses offers; `AppVerticalPromotionSlot` is the shared view entry for verticals. Home is unchanged. Do not add provider URLs, local cards, analytics calls, or a second catalog at the call site. Use the existing per-page photo URLs as `reservedPhotoUrls` where available so the central resolver can avoid image reuse.

## Hotels: isolated shared layout

The app Hotels layout renders the booking page unchanged, then the evergreen hotel-only slot. The layout does not use cookies, headers, search params, or a request-time ad lookup. It shows the slot only next to the booking shell (`data-app-hotel-search`), not for the sibling directory page. The CTA is the existing `#hotel-booking-heading` anchor, so an open booking itinerary/query is not replaced. Do not remove `force-static` or copy a booking component to another route.

The static slot rejects all date-bounded campaigns, even when a build occurs within their window: cached or prerendered HTML cannot reliably expire a dated campaign. Test reloading a city-qualified booking, directory mode, focus and CTA anchor, exactly one booking widget, one distinct hotel-category image and no overflowing layout before merge.

## Flights: one owner hook after accepted comparison results (PR #300)

Leave `src/app/app/flights/page.tsx` and both comparison components untouched until the flight change is reviewed. Mount the shared wrapper at the end of the **app** comparison results—not before the initial form or in the app root layout:

```tsx
const arrival = submitted && valid
  ? localMarketplacePlaces(context.destination, true).find(p => p.code === context.destination && p.countryCode)
  : undefined;
// Below the results, only for surface === "app":
<AppVerticalPromotionSlot surface="flights"
  verifiedArrival={arrival ? {city: arrival.name, country: arrival.countryCode, verified: true} : undefined}
  reservedPhotoUrls={existingVisibleEditorialUrls} />
```

The snippets refer to existing `readFlightComparison` status and local airport-index lookup from PR #300. An opaque supplier result ID, home city, raw query string, or the non-catalog “Airport” fallback is **not** verified arrival. Do not pass a `reviewDisruption` flag from the standard comparison form: that requires an explicit disruption-help action and is not a compensation eligibility decision. Empty or invalid trips render no promotions.

## Transport: one owner hook after route results (PR #303 and an app-owned template)

PR #303 currently owns the web Transport page and console. It is not safe to infer the currently selected client mode from a Next layout or promote a generic car/transfer option among train, bus or ferry results. Do not inject this app-only slot into `/transport` until an app-owned result/template supplies a matched output.

Once a real app transport surface has a verified route and one of the registry’s matching supported modes, use `<AppVerticalPromotionSlot surface="transport" verifiedMode={mode} reservedPhotoUrls={existingVisibleEditorialUrls} />` below those results. Supported current modes are `airport-transfer`, `car-rental`, and `cruise`. Do not mount it on the same service’s gateway merely to link back to itself. Unsupported modes, invalid routes, and the existing web Transport flow stay promotion-free. Never displace the original 12Go result, disclosures, or approved supplier selection.

All placements require preview verification and a normal gated rollout. This candidate does not merge or deploy any owner branch.
