import { NextResponse } from "next/server";
import { cleanDate, cleanIata, cleanString } from "@/lib/security/validators";
import { findBookawayRoute } from "@/lib/travel/bookaway-routes";

const placePattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'(),-]*$/u;
const fields = new Set(["mode", "city", "from", "to", "start", "end", "people", "ground", "provider", "surface"]);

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
    return city && start && end
      ? target("/app/hotels", { view: "booking", city, checkin: start, checkout: end, adults: people, rooms: "1" })
      : invalid();
  }
  if (mode === "ground" || mode === "flights") {
    const from = mode === "flights" ? cleanIata(params.get("from")) : place("from");
    const to = mode === "flights" ? cleanIata(params.get("to")) : place("to");
    if (!from || !to || from.toLowerCase() === to.toLowerCase() || !start) return invalid();
    const journey = { from, to, date: start, people };
    if (mode === "flights") return target("/go/transport/search", { ...journey, mode: "flight" });
    const ground = params.get("ground");
    const provider = params.get("provider") ?? "auto";
    if (!ground || !["train", "bus", "ferry"].includes(ground) || !["auto", "bookaway", "klook"].includes(provider)) return invalid();
    if (provider === "bookaway" && findBookawayRoute(ground, from, to)) return target("/go/transport/bookaway", { ...journey, mode: ground });
    return target("/go/transport/reserve", { ...journey, mode: ground, ...(provider === "klook" ? { option: "alternative" } : {}) });
  }
  const query = place("city");
  if (!query) return invalid();
  if (mode === "tours") return target("/tours", { city: query });
  if (mode === "tickets") return target("/tickets", { q: query });
  return invalid();
}
