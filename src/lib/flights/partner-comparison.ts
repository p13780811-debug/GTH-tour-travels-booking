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
  const routeValid = Boolean(origin && destination && origin !== destination &&
    (query.people === undefined || validPeople) &&
    (query.currency === undefined || query.currency === "" || currency));
  const valid = routeValid && departDate >= today && departDate <= latest &&
    (query.returnDate === undefined || query.returnDate === "" || returnDate > departDate && returnDate <= latest);
  const undated = routeValid && [query.departDate,query.returnDate].every(value=>value===undefined || value==="");
  return {context, valid, undated, today, latest, submitted:query.compare === "1"};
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

/** Documented TPWL compact itinerary format. No fare data or supplier API access.
 * Date selection is validated before encoding; TPWL itself owns the resulting
 * itinerary, filters, fare availability and checkout. */
export function whiteLabelFlightHref(context: FlightComparison, surface: ComparisonSurface, now = new Date()): string | null {
  const checked = readFlightComparison({...context,compare:"1"},now);
  if (!checked.valid) return null;
  const {origin,destination,departDate,returnDate,people}=checked.context;
  const ddmm=(date:string)=>date.slice(8,10)+date.slice(5,7);
  const token=origin+ddmm(departDate)+destination+(returnDate?ddmm(returnDate):"")+people;
  return comparisonPath(surface)+"?"+new URLSearchParams({flightSearch:token})+"#flight-search";
}

/** Decode only a documented adult-only economy itinerary. Never infer
 * multi-city, cabin class, child counts, or provider-specific fare options. */
export function flightContextFromWhiteLabel(token: unknown, now = new Date()): FlightComparison | null {
  if(typeof token!=="string")return null;
  const m=/^([A-Z]{3})(\d{2})(\d{2})([A-Z]{3})(?:(\d{2})(\d{2}))?([1-8])$/.exec(token);
  if(!m)return null;
  const [,origin,dd,mm,destination,returnDD,returnMM,people]=m;
  const nextDate=(d:string,month:string,after:string)=>{
    const year=Number(after.slice(0,4));
    for(const y of [year,year+1]){
      const date=dateValue(y+"-"+month+"-"+d);
      if(date&&date>=after)return date;
    }
    return "";
  };
  const departDate=nextDate(dd,mm,now.toISOString().slice(0,10));
  const returnDate=returnDD?nextDate(returnDD,returnMM,departDate):"";
  if(!departDate||returnDD&&!returnDate)return null;
  const checked=readFlightComparison({origin,destination,departDate,returnDate,people},now);
  return checked.valid?checked.context:null;
}
/** Trip.com prefilled result support is intentionally one-way economy only. */
export function tripContextFromWhiteLabel(token: unknown, now = new Date()): FlightComparison | null {
  const context=flightContextFromWhiteLabel(token,now);
  return context&&!context.returnDate?context:null;
}
export type FlightWorkspaceQuery = Parameters<typeof readFlightComparison>[0] & { flightSearch?: unknown; engine?: unknown; destinationCity?: unknown };
export function readFlightWorkspace(query: FlightWorkspaceQuery, now = new Date(), surface: ComparisonSurface = "web") {
  const comparison=readFlightComparison(query,now);
  const results=typeof query.flightSearch==="string"&&/^[A-Za-z0-9]{10,40}$/.test(query.flightSearch);
  const trip=!results&&query.engine==="trip";
  const prefill=!results&&!trip&&query.engine!=="legacy"&&(comparison.submitted||Boolean(comparison.context.origin||comparison.context.destination||comparison.context.departDate||(typeof query.destinationCity==="string"&&query.destinationCity.trim())));
  // Discovery is allowed without dates, booking validation remains separate.
  const shortcut = prefill && !comparison.submitted && query.flightSearch === undefined && comparison.undated;
  return { ...comparison, results, trip, prefill, shortcut, showForm:trip||prefill,
    redirectHref:prefill&&comparison.submitted&&comparison.valid?whiteLabelFlightHref(comparison.context,surface,now):null };
}
