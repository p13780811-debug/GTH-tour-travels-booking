import "server-only";

import {
  hotelWhiteLabelUrl, normalizeHotelOccupancies,
} from "../travel/hotel-whitelabel";
import { contextualHotelHref, cardStay } from "./deepLinkFactory";
import type { CityContext, TravelQuery } from "./cityContext";
import { adapterResult, type AdapterResult } from "./adapterTypes";
import {
  isSafeProviderOutboundUrl,
  type ProviderId,
} from "./providerRegistry";

/**
 * The source of a Nuitee Place ID must be the DB-backed CityContext resolver.
 * HopeGoo's generic approved affiliate landing must not be advertised as
 * city-specific, nor receive invented dates/occupancy query fields.
 */
export function resolveHotelAdapter(
  city: CityContext, travel: TravelQuery, selectedProvider: ProviderId, now=new Date(),
): AdapterResult {
  if (selectedProvider === "hopegoo") {
    const href=contextualHotelHref({city:city.name,country:city.country_code,checkin:travel.checkin,checkout:travel.checkout,adults:travel.adults,children:travel.children,currency:travel.currency},now);
    return adapterResult("internal_discovery","provider_selection_required","hopegoo",href);
  }
  if (selectedProvider !== "nuitee") {
    return adapterResult("unavailable", "unsupported_service", selectedProvider, null);
  }

  const defaults=cardStay(now);
  const stay = {
    checkin: travel.checkin ?? defaults.checkin,
    checkout: travel.checkout ?? defaults.checkout,
    occupancies: normalizeHotelOccupancies([{
      adults: travel.adults, children: [...travel.children],
    }]),
  };
  if (!stay.occupancies) {
    return adapterResult("unavailable", "invalid_route", "nuitee", null);
  }

  if (city.verifiedNuiteePlaceId && stay?.occupancies) {
    const href = hotelWhiteLabelUrl({
      placeId: city.verifiedNuiteePlaceId,
      checkin: stay.checkin, checkout: stay.checkout,
      occupancies: stay.occupancies, currency: travel.currency,
    });
    if (isSafeProviderOutboundUrl("nuitee", href)) {
      return adapterResult("verified_deep_link", "verified_supplier_identity", "nuitee", href, true);
    }
  }

  const href=contextualHotelHref({city:city.name,country:city.country_code,checkin:stay.checkin,checkout:stay.checkout,adults:travel.adults,children:travel.children,currency:travel.currency},now);
  return adapterResult("internal_discovery","missing_verified_identifier","nuitee",href,false);
}
