import {
  HOTEL_BOOKING_ORIGIN,
  hotelWhiteLabelUrl,
  normalizeHotelOccupancies,
  type HotelBookingSearch,
  type HotelOccupancy,
} from "./hotel-whitelabel";

/**
 * One zero-API handoff for GTH hotel booking intent. A hotelId here must come
 * from a verified supplier record, never an OSM/database listing ID.
 * The White Label documents placeId (not arbitrary city text) for city results.
 */
/** Public destination identifiers. First four preserve the existing reviewed baseline.
 * Remaining records transcribed from owner-provided hosted booking results on 2026-12-14.
 * No rates, dates, credentials or room availability are stored here. Area IDs such
 * as Goa, Bali and Maldives are not interchangeable with their constituent cities.
 */
export const HOTEL_DESTINATIONS = [
  ["Mumbai","IN","ChIJwe1EZjDG5zsRaYxkjY_tpF0"],
  ["London","GB","ChIJdd4hrwug2EcRmSrV3Vo6llI"],
  ["Tokyo","JP","ChIJ51cu8IcbXWARiRtXIothAS4"],
  ["Melbourne","AU","ChIJ90260rVG1moRkM2MIXVWBAQ"],
  ["Kolkata","IN","ChIJZ_YISduC-DkRvCxsj-Yw40M"],
  ["Delhi","IN","ChIJLbZ-NFv9DDkRQJY4FbcFcgM"],
  ["Goa","IN","ChIJQbc2YxC6vzsRkkDzYv-H-Oo"],
  ["Dubai","AE","ChIJRcbZaklDXz4RYlEphFBu5r0"],
  ["Singapore","SG","ChIJdZOLiiMR2jERxPWrUs9peIg"],
  ["Bangkok","TH","ChIJ82ENKDJgHTERIEjiXbIAAQE"],
  ["Rotherham","GB","ChIJJ0AV2EEKeUgRAdZzBt6rT10"],
  ["Paris","FR","ChIJD7fiBh9u5kcRYJSMaMOCCwQ"],
  ["Amsterdam","NL","ChIJVXealLU_xkcRja_At0z9AGY"],
  ["New York","US","ChIJOwg_06VPwokRYv534QaPC8g"],
  ["Istanbul","TR","ChIJawhoAASnyhQR0LABvJj-zOE"],
  ["Hong Kong","HK","ChIJD5gyo-3iAzQRfMnq27qzivA"],
  ["Doha","QA","ChIJf-jc_zTFRT4RsdTPeJ8x2UQ"],
  ["Sydney","AU","ChIJP3Sa8ziYEmsRUKgyFmh9AQM"],
  ["Kuala Lumpur","MY","ChIJ0-cIvSo2zDERmWzYQPUfLiM"],
  ["Rotterdam","NL","ChIJfcRUX2C3xUcRhUtelay7KVI"],
  ["Bengaluru","IN","ChIJbU60yXAWrjsR4E9-UejD3_g"],
  ["Pune","IN","ChIJARFGZy6_wjsRQ-Oenb9DjYI"],
  ["Chennai","IN","ChIJYTN9T-plUjoRM9RjaAunYW4"],
  ["Hyderabad","IN","ChIJx9Lr6tqZyzsRwvu6koO3k64"],
  ["Ahmedabad","IN","ChIJSdRbuoqEXjkRFmVPYRHdzk8"],
  ["Jaipur","IN","ChIJgeJXTN9KbDkRCS7yDDrG4Qw"],
  ["Digha","IN","ChIJTahUxEbNHDoRWRygemi5ZtE"],
  ["Kochi","IN","ChIJv8a-SlENCDsRkkGEpcqC1Qs"],
  ["Phuket","TH","ChIJT1JixOIxUDARIbo9BoWayuk"],
  ["Bali","ID","ChIJoQ8Q6NNB0S0RkOYkS7EPkSQ"],
  ["Maldives","MV","ChIJvXv7qr-ZtSQRiWKVgeEJRUE"],
  ["Abu Dhabi","AE","ChIJufI-cg9EXj4RCBGXQZMuzMc"],
  ["Rome","IT","ChIJu46S-ZZhLxMROG5lkwZ3D7k"],
  ["Barcelona","ES","ChIJ5TCOcRaYpBIRCmZHTz37sEQ"],
  ["Auckland","NZ","ChIJ--acWvtHDW0RF5miQ2HvAAU"],
  ["Cape Town","ZA","ChIJ1-4miA9QzB0Rh6ooKPzhf2g"],
] as const;
const aliases:Readonly<Record<string,string>>={bangalore:"bengaluru",bombay:"mumbai",calcutta:"kolkata",cochin:"kochi"};
function destinationKey(value:string){const key=value.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();return Object.hasOwn(aliases,key)?aliases[key]:key;}
export function findHotelDestination(city?:string,country?:string,placeId?:string){
 return HOTEL_DESTINATIONS.find(([name,code,id])=>(city===undefined||name.toLowerCase()===destinationKey(city))&&(country===undefined||country===code)&&(placeId===undefined||placeId===id));
}

/** Known travel destinations awaiting exact Place ID verification.
 * Unknown locations also work via provider search; none of these entries
 * claim a verified ID or guaranteed available inventory.
 */
export const CITY_SEARCH_FALLBACKS = [
  "goa", "delhi", "new delhi", "jaipur", "bengaluru", "bangalore",
  "kolkata", "chennai", "hyderabad", "kochi", "cochin", "pune",
  "ahmedabad", "varanasi", "udaipur", "dubai", "abu dhabi",
  "singapore", "bangkok", "phuket", "bali", "denpasar",
  "paris", "new york", "kuala lumpur", "hong kong",
  "sydney", "rome", "barcelona", "amsterdam",
] as const;

const genericWords = /\b(?:hotels?|stays?|resorts?|accommodations?|lodgings?|rooms?|find|search|book|booking|best|cheap|top|in|near|at|around|for)\b/giu;
const days = 86_400_000;
const dateText = (value: Date) =>
  [String(value.getFullYear()).padStart(4, "0"), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
const nextLocalDate = (now: Date, offset: number) =>
  dateText(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
const dateNumber = (value: unknown) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === value ? date : NaN;
};
const positive = (value: unknown, max: number, fallback: number) => {
  const num = typeof value === "string" && /^\d{1,2}$/.test(value) ? Number(value) : value;
  return typeof num === "number" && Number.isInteger(num) && num >= 1 && num <= max ? num : fallback;
};
const safeId = (value: unknown, max = 100) =>
  typeof value === "string" && value.length <= max && /^[A-Za-z0-9_-]+$/.test(value) ? value : null;

export function cleanHotelDestination(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(genericWords, " ").replace(/[.,]+$/g, "")
    .replace(/\s+/g, " ").trim();
  // Keep user-controlled strings OUT of supplier paths. Non-Latin city names
  // are accepted as text but need a reviewed placeId to become a booking URL.
  if (cleaned.length < 2 || cleaned.length > 80 ||
      !/^[\p{L}\p{M}][\p{L}\p{M}\p{N}\s.'-]*$/u.test(cleaned)) return null;
  if (cleaned.toLocaleLowerCase("en") === "me") return null;
  return cleaned;
}

export function resolveHotelDates(checkIn: unknown, checkOut: unknown, now = new Date()) {
  const start = dateNumber(checkIn), end = dateNumber(checkOut);
  const today = dateNumber(dateText(now));
  if (Number.isFinite(start) && Number.isFinite(end) &&
      start >= today && start <= today + 730 * days &&
      end - start >= days && end - start <= 90 * days) {
    return {checkin: checkIn as string, checkout: checkOut as string, defaulted: false};
  }
  return {checkin: nextLocalDate(now, 1), checkout: nextLocalDate(now, 2), defaulted: true};
}

export type HotelRouteIntent = {
  hotelId?: string;
  destination?: string;
  placeId?: string;
  countryCode?: string;
  /** Explicit stay searches may use the owner-captured catalogue; preserve legacy card/partner contracts. */
  useOwnerCatalogue?: boolean;
  checkIn?: string;
  checkOut?: string;
  adults?: number | string;
  rooms?: number | string;
  occupancies?: HotelOccupancy[];
  currency?: string;
};
export type HotelRouteResolution =
  | {status: "ready"; kind: "hotel" | "city"; url: string; destination?: string; datesDefaulted: boolean}
  | {status: "unmapped"; kind: "city"; destination: string; url: string; datesDefaulted: boolean}
  | {status: "invalid"; kind: "hotel" | "city"};

/** A supplier-hosted destination picker for cities without an approved Place ID.
 * The official White Label listing route accepts no arbitrary city-name param.
 * Never add an unverified placeId or pretend this link is a city results page.
 */
export function hotelWhiteLabelSearchUrl(currency?: string, stay?: {
  checkin: string; checkout: string; occupancies: HotelOccupancy[];
}): string {
  // /hotels is the supplier results route and requires a verified placeId.
  // The root is the supplier-operated destination search (not empty results).
  const url = new URL("/", HOTEL_BOOKING_ORIGIN);
  url.searchParams.set("language", "en");
  url.searchParams.set("currency",
    ["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"].includes(currency ?? "") ? currency! : "INR");
  if(stay) {
    url.searchParams.set("checkin",stay.checkin);
    url.searchParams.set("checkout",stay.checkout);
    url.searchParams.set("occupancies",btoa(JSON.stringify(stay.occupancies)));
    url.searchParams.set("adults",String(stay.occupancies.reduce((n,room)=>n+room.adults,0)));
    url.searchParams.set("rooms",String(stay.occupancies.length));
  }
  return url.toString();
}

/**
 * No fetch, SDK, autocomplete, geocoding, token or database call.
 * URLSearchParams and hotelWhiteLabelUrl encode every parameter exactly once.
 * An unmapped city deliberately stays unresolved instead of inventing a Place ID.
 */
export function resolveHotelRoute(intent: HotelRouteIntent, now = new Date()): HotelRouteResolution {
  const kind = intent.hotelId !== undefined ? "hotel" : "city";
  const hotelId = intent.hotelId === undefined ? null : /^(?:lp)[0-9a-f]{5,32}$/.test(intent.hotelId) ? intent.hotelId : null;
  if (kind === "hotel" && !hotelId) return {status: "invalid", kind};
  const destination = cleanHotelDestination(intent.destination);
  if (intent.placeId !== undefined && !safeId(intent.placeId, 255)) return {status:"invalid",kind};
  // Only supplier-reviewed city IDs are accepted for GTH-created deep links.
  // Unknown arbitrary IDs must use the supplier picker rather than guessed inventory.
  const matched = destination || intent.placeId ? findHotelDestination(destination ?? undefined,intent.countryCode,intent.placeId) : undefined;
  const placeId = matched && (intent.useOwnerCatalogue || HOTEL_DESTINATIONS.slice(0,4).some(row=>row[2]===matched[2])) ? matched[2] : null;
  if (intent.placeId !== undefined && !placeId) return {status:"invalid",kind};
  if (kind === "city" && !placeId && !destination) return {status: "invalid", kind};
  const dates = resolveHotelDates(intent.checkIn, intent.checkOut, now);
  // Never silently replace a supplied invalid/expired date with tomorrow.
  // Defaults apply only when the traveller has not selected dates at all.
  if((intent.checkIn!==undefined || intent.checkOut!==undefined) && dates.defaulted)
    return {status:"invalid",kind};
  // Likewise an invalid supplied room/guest value is not a booking for two.
  if((intent.adults!==undefined && positive(intent.adults,20,0)===0) ||
     (intent.rooms!==undefined && positive(intent.rooms,8,0)===0))
    return {status:"invalid",kind};
  const adults = positive(intent.adults, 20, 2);
  const rooms = positive(intent.rooms, 8, 1);
  // The compact GTH form takes TOTAL adults across all rooms.
  // The supplier requires one occupancy with >=1 adult for every room.
  const occupancy = intent.occupancies ? normalizeHotelOccupancies(intent.occupancies) : null;
  if (intent.occupancies && !occupancy) return {status:"invalid",kind};
  if (!occupancy && adults < rooms) return {status:"invalid",kind};
  const occupancies: HotelOccupancy[] = occupancy ??
    Array.from({length: rooms}, (_, index) => ({
      adults: Math.floor(adults / rooms) + (index < adults % rooms ? 1 : 0),
      children: [],
    }));
  const currency = ["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"].includes(intent.currency ?? "")
    ? intent.currency! : "INR";
  if(kind==="city" && !placeId) {
    return {status:"unmapped",kind,destination:destination!,
      url:hotelWhiteLabelSearchUrl(currency,{checkin:dates.checkin,checkout:dates.checkout,occupancies}),
      datesDefaulted:dates.defaulted};
  }
  const search: HotelBookingSearch = {
    ...(hotelId ? {hotelId} : {placeId: placeId!}),
    checkin: dates.checkin, checkout: dates.checkout, occupancies, currency,
  };
  const url = new URL(hotelWhiteLabelUrl(search));
  if(kind==="city"&&matched&&intent.useOwnerCatalogue)url.searchParams.set("name",matched[0]);
  // The documented source of truth for guests is encoded occupancies.
  // These plain fields are appended for compatibility with White Label search controls.
  url.searchParams.set("adults", String(occupancies.reduce((sum, room) => sum + room.adults, 0)));
  url.searchParams.set("rooms", String(occupancies.length));
  return {status: "ready", kind, url: url.toString(),
    ...(destination ? {destination} : {}), datesDefaulted: dates.defaulted};
}

/** Backward-compatible zero-API handoff. Unknown cities open the provider's
 * own destination search interface; no on-site OSM search is forced.
 */
export function unverifiedHotelDestinationHref(destination: string, currency?: string): string {
  const result=resolveHotelRoute({destination,currency});
  return result.status==="invalid" ? hotelWhiteLabelSearchUrl(currency) : result.url;
}

/** Event CTAs always enter the existing booking flow, never a legacy supplier
 * corporate-domain alias. Resolve dates at click time (not during static builds).
 * Unknown cities retain their hint in the official destination-picker UI.
 */
export function eventHotelBookingHref(city: unknown, countryCode?: string | null): string {
  const destination=cleanHotelDestination(city);
  const country=typeof countryCode==="string" && /^[A-Z]{2}$/.test(countryCode)?countryCode:undefined;
  const params=new URLSearchParams();
  if(destination)params.set("city",destination);
  if(country)params.set("country",country);
  if(destination && resolveHotelRoute({destination,countryCode:country}).status==="ready")
    return "/api/hotels/booking?"+params.toString();
  params.set("view","booking");
  return "/hotels?"+params.toString()+"#hotel-booking-experience";
}
