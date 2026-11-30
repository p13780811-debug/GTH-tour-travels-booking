import { NextResponse } from "next/server";
import { cleanDate, cleanIata, cleanString } from "@/lib/security/validators";
import {airportIndex} from "@/lib/travel/nuiteeAirportIndex";
import { marketplaceHotelHandoff } from "@/lib/travel/marketplace-hotel-handoff";

const placePattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'(),-]*$/u;
const fields = new Set(["mode", "city", "from", "to", "start", "end", "people", "ground", "provider", "surface", "country"]);

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const surface = params.get("surface") === "app" ? "/app" : "/";
  const redirect = (location: string) => new NextResponse(null, { status: 303, headers: {
    Location: location, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  } });
  const invalid = () => redirect(surface + "?marketplace=invalid#marketplace-search");
  const target = (path: string, values: Record<string, string>) => redirect(path + "?" + new URLSearchParams(values));
  if (params.toString().length > 1000 || [...params.keys()].some(key => !fields.has(key) || params.getAll(key).length !== 1)) return invalid();

  const mode = params.get("mode");
  const country=params.get("country")||undefined;
  if(country&&!/^[A-Z]{2}$/.test(country))return invalid();
  const start = cleanDate(params.get("start"));
  const end = cleanDate(params.get("end"));
  const today = new Date().toISOString().slice(0, 10);
  const limit = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10);
  const place = (key: string) => cleanString(params.get(key)?.normalize("NFKC"), { min: 2, max: 75, pattern: placePattern });
  const people = params.get("people") ?? "2";
  if (!/^[1-8]$/.test(people) ||
      (params.has("start") && (!start || start < today || start > limit)) ||
      (params.has("end") && (!end || !start || end <= start || end > limit))) return invalid();

  if (mode === "hotels") {
    const city = place("city");
    if (!city || !start || !end) return invalid();
    const handoff = marketplaceHotelHandoff(city, start, end, people,country);
    if (!handoff) return invalid();
    return redirect(handoff);
  }
  if (mode === "ground" || mode === "flights") {
    const from = mode === "flights" ? cleanIata(params.get("from")) : place("from");
    const to = mode === "flights" ? cleanIata(params.get("to")) : place("to");
    if (!from || !to || from.toLowerCase() === to.toLowerCase() || !start) return invalid();
    const journey = { from, to, date: start, people };
    if(mode==="flights"){
      const a=airportIndex.find(item=>item.code===from),b=airportIndex.find(item=>item.code===to);
      if(!a||!b)return invalid();
      const supported=new Set(["IN","TH","MY","SG","VN","ID","PH","JP","KH","LA","LK","NP","AE"]);
      if(supported.has(a.countryCode)&&supported.has(b.countryCode)&&a.city.toLowerCase()!==b.city.toLowerCase())
        return target("/go/transport/search",{from:a.city,to:b.city,date:start,people,mode:"flight"});
      // The existing worldwide flight widget does not guarantee query prefill.
      // Retain the selected itinerary, never generate a guessed global route slug.
      return target(surface==="/app"?"/app/flights":"/flights",{engine:"alternative",origin:from,destination:to,departDate:start,people});
    }
    const ground = params.get("ground");
    const provider = params.get("provider") ?? "auto";
    if (!ground || !["train", "bus", "ferry"].includes(ground) || !["auto", "bookaway", "klook"].includes(provider)) return invalid();
    if (provider === "auto") return target("/go/transport/reserve", { ...journey, mode: ground });
    return target("/go/transport/reserve", { ...journey, mode: ground, option: provider === "klook" ? "alternative" : "bookaway" });
  }
  const query = place("city");
  if (!query) return invalid();
  if (mode === "tours") return target("/tours", { city: query });
  if (mode === "tickets") return target("/tickets", { q: query });
  return invalid();
}
