import { NextResponse } from "next/server";
import { cleanDate, cleanIata, cleanString } from "@/lib/security/validators";
import {tripFlightSearchHref} from "@/lib/travel/trip-direct-affiliate";
import {worldwideFlightHandoff} from "@/lib/travel/worldwide-flight-handoff";
import { resolveLinkPreferences, cleanLinkCurrency, cleanLinkLocale, readSavedLinkPreferences, selectedPreferenceCookies } from "@/lib/router/deepLinkFactory";
import { readVercelGeoPreference } from "@/lib/router/edgeGeoAutoDetect";
import { marketplaceHotelHandoff } from "@/lib/travel/marketplace-hotel-handoff";

const placePattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'(),-]*$/u;
const fields = new Set(["mode", "city", "from", "to", "start", "end", "people", "ground", "provider", "surface", "country", "currency", "locale"]);

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const surface = params.get("surface") === "app" ? "/app" : "/";
  let saveCookies:string[]=[];
  const redirect = (location: string) => {
    const response=new NextResponse(null, { status: 303, headers: {
      Location: location, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    } });
    if(!location.includes("marketplace=invalid"))for(const value of saveCookies)response.headers.append("Set-Cookie",value);
    return response;
  };
  const invalid = () => redirect(surface + "?marketplace=invalid#marketplace-search");
  const target = (path: string, values: Record<string, string>) => redirect(path + "?" + new URLSearchParams(values));
  if (params.toString().length > 1000 || [...params.keys()].some(key => !fields.has(key) || params.getAll(key).length !== 1)) return invalid();

  if(params.has("surface")&&!["app","web"].includes(params.get("surface")||""))return invalid();
  const mode = params.get("mode");
  const country=params.get("country")||undefined;
  if(country&&!/^[A-Z]{2}$/.test(country))return invalid();
  const common=["mode","surface","people","start","end","currency","locale"];
  const selected={currency:params.get("currency")||undefined,locale:params.get("locale")||undefined};
  if(selected.currency&&!cleanLinkCurrency(selected.currency)||selected.locale&&!cleanLinkLocale(selected.locale))return invalid();
  const geo=readVercelGeoPreference(request.headers);
  const saved=readSavedLinkPreferences(request.headers.get("cookie"));
  const preferences=resolveLinkPreferences({selected,saved,visitorCountry:geo.countryCode,visitorLocale:geo.countryCode?geo.locale:undefined,destinationCountry:country});
  saveCookies=selectedPreferenceCookies(selected);
  const scoped=mode==="hotels"?["city","country"]:mode==="flights"?["from","to"]:mode==="ground"?["from","to","ground","provider"]:mode==="tours"?["city","country"]:mode==="tickets"?["city"]:[];
  if([...params.keys()].some(key=>!common.includes(key)&&!scoped.includes(key)))return invalid();
  const start = cleanDate(params.get("start"));
  const end = cleanDate(params.get("end"));
  const today = new Date().toISOString().slice(0, 10);
  const limit = new Date(Date.now() + 364 * 86_400_000).toISOString().slice(0, 10);
  const place = (key: string) => cleanString(params.get(key)?.normalize("NFKC"), { min: 2, max: 75, pattern: placePattern });
  const people = params.get("people") ?? "2";
  if (!/^[1-8]$/.test(people) ||
      (params.has("start") && (!start || start < today || start > limit)) ||
      (params.has("end") && (!end || !start || end <= start || end > limit))) return invalid();

  if (mode === "hotels") {
    const city = place("city");
    if (!city || !start || !end) return invalid();
    const handoff = marketplaceHotelHandoff(city, start, end, people,country,preferences);
    if (!handoff) return invalid();
    return redirect(handoff);
  }
  if (mode === "ground" || mode === "flights") {
    const from = mode === "flights" ? cleanIata(params.get("from")) : place("from");
    const to = mode === "flights" ? cleanIata(params.get("to")) : place("to");
    if (!from || !to || from.toLowerCase() === to.toLowerCase() || !start) return invalid();
    const journey = { from, to, date: start, people };
    if(mode==="flights"){
      const marker=process.env.TRAVELPAYOUTS_MARKER||process.env.AVIASALES_PARTNER_ID;
      const worldwide=worldwideFlightHandoff(from,to,start,people,marker,end??undefined);
      if(worldwide)return redirect(worldwide);
      const trip=!end?tripFlightSearchHref(from,to,start,people):null;
      if(trip)return redirect(trip);
      // A known tracked Trip.com flight entry is available on the alternative
      // screen; do not pretend it is a date-prefilled result.
      return target(surface==="/app"?"/app/flights":"/flights",{engine:"alternative",origin:from,destination:to,departDate:start,people,...preferences,...(end?{returnDate:end}:{})});
    }
    const ground = params.get("ground");
    const provider = params.get("provider") ?? "auto";
    if (!ground || !["train", "bus", "ferry", "transfer"].includes(ground) || !["auto", "bookaway", "klook"].includes(provider)) return invalid();
    if (provider === "auto") return target("/go/transport/reserve", { ...journey, mode: ground });
    return target("/go/transport/reserve", { ...journey, mode: ground, option: provider === "klook" ? "alternative" : "bookaway" });
  }
  const query = place("city");
  if (!query) return invalid();
  if (mode === "tours") return target("/tours", { city: query,...(country?{country}:{}) });
  if (mode === "tickets") return target("/tickets", { q: query });
  return invalid();
}
