/** Only route pages verified on 12Go; never infer another airport in the same city. */
const routeSlugs = {
  "BOM-GOI": ["Mumbai", "Goa"], "GOI-BOM": ["Goa", "Mumbai"],
  "BKK-CNX": ["Bangkok", "Chiang Mai"], "CNX-BKK": ["Chiang Mai", "Bangkok"],
} as const;
export const comparisonCurrencies = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD", "JPY"] as const;

type Query = { compare?: unknown; origin?: unknown; destination?: unknown; departDate?: unknown; returnDate?: unknown; people?: unknown; currency?: unknown };
export type ComparisonSurface = "web" | "app";
export type FlightComparison = {
  origin: string; destination: string; departDate: string; returnDate: string;
  people: string; currency: "" | (typeof comparisonCurrencies)[number];
};
export const comparisonPath = (surface: ComparisonSurface) => surface === "app" ? "/app/flights" : "/flights";
const day = 86_400_000;
const iata = (value: unknown) => typeof value === "string" && /^[A-Z]{3}$/.test(value) ? value : "";
const dateValue = (value: unknown) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const asDate = new Date(value + "T00:00:00Z");
  return Number.isFinite(asDate.valueOf()) && asDate.toISOString().slice(0,10) === value ? value : "";
};

export function readFlightComparison(query: Query, now = new Date()) {
  const origin = iata(query.origin), destination = iata(query.destination);
  const departDate = dateValue(query.departDate), returnDate = dateValue(query.returnDate);
  const validPeople = typeof query.people === "string" && /^[1-8]$/.test(query.people);
  const people = validPeople ? query.people as string : "1";
  const currency = comparisonCurrencies.find(code => code === query.currency) ?? "";
  const today = now.toISOString().slice(0,10);
  const latest = new Date(now.valueOf() + 364 * day).toISOString().slice(0,10);
  const context: FlightComparison = {origin,destination,departDate,returnDate,people,currency};
  const valid = Boolean(origin && destination && origin !== destination && departDate >= today && departDate <= latest &&
    (query.returnDate === undefined || query.returnDate === "" || returnDate > departDate && returnDate <= latest) &&
    (query.people === undefined || validPeople) &&
    (query.currency === undefined || query.currency === "" || currency));
  return {context, valid, today, latest, submitted:query.compare === "1"};
}

export function flightComparisonLinks(context: FlightComparison, surface: ComparisonSurface) {
  const {origin,destination,departDate,returnDate,people,currency} = context;
  const itinerary = {origin,destination,departDate,people,...(returnDate ? {returnDate} : {}),...(currency ? {currency} : {})};
  const hrefForSurface = (target: ComparisonSurface) => comparisonPath(target) + "?" + new URLSearchParams({compare:"1",...itinerary}) + "#flight-comparison";
  const aviasales = "/go/marketplace?" + new URLSearchParams({mode:"flights",surface,from:origin,to:destination,start:departDate,people,...(returnDate ? {end:returnDate} : {}),...(currency ? {currency} : {})});
  const key = origin + "-" + destination;
  const cities = Object.hasOwn(routeSlugs,key) ? routeSlugs[key as keyof typeof routeSlugs] : undefined;
  // Existing 12Go handler takes date/people. It does not support return/currency;
  // keep those visible in GTH and prompt the traveller to confirm on 12Go.
  const twelveGo = cities ? "/go/transport/search?" + new URLSearchParams({mode:"flight",from:cities[0],to:cities[1],date:departDate,people}) : null;
  return {aviasales,twelveGo,otherSurface:hrefForSurface(surface === "app" ? "web" : "app")};
}
