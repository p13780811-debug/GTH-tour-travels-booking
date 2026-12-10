import { NextRequest, NextResponse } from "next/server";
import { railBookingChoices } from "@/lib/travel/rail-booking-choices";
import { connectedGroundPlan,readGroundIntent,retainedGroundHref } from "@/lib/travel/connected-transport-search";

/**
 * Single-search partner handoff for bus, train, ferry, and optional flights.
 * Use the existing branded White Label route format for bus, train, ferry and flights.
 * on the supplier's public pages; date/people are best-effort supplier query
 * preferences and must be reconfirmed there.
 * User explicitly submits the form before this navigation; no cookie stuffing.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODES = new Set(["bus", "train", "ferry", "flight"] as const);
const PROVIDER_ORIGIN = "https://transport.gthproglobal.com";

function single(params: URLSearchParams, key: string): string | null {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] : null;
}

function locationSlug(value: string | null): string | null {
  if (!value || value.length > 80) return null;
  const text = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  // No URL control characters, path separators, HTML or query delimiters.
  if (text.length < 2 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,()'-]{1,79}$/u.test(text)) return null;
  const slug = text.normalize("NFKD").replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en").replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return slug.length >= 2 && slug.length <= 120 ? encodeURIComponent(slug) : null;
}

function validDeparture(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return false;
  const now = Date.now();
  return time >= now - 2 * 86400_000 && time <= now + 400 * 86400_000;
}

function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export async function GET(request: NextRequest) {
  let params = request.nextUrl.searchParams;
  // Progressive enhancement for the exact-station train form. Never send
  // station IDs such as IN-CSMT as unverified provider slugs.
  if (params.has("railSearch")) {
    const from = single(params, "from"), to = single(params, "to");
    const date = single(params, "date"), people = single(params, "people");
    const safe = [...params.keys()].every(key => ["mode","from","to","date","people","railSearch"].includes(key) && params.getAll(key).length === 1)
      && single(params,"mode") === "train" && single(params,"railSearch") === "1"
      && from && to && /^IN-[A-Z][A-Z0-9]{1,5}$/.test(from) && /^IN-[A-Z][A-Z0-9]{1,5}$/.test(to)
      && from !== to && validDeparture(date) && people && /^[1-8]$/.test(people);
    const fallback = new URL("/train", request.url);
    fallback.hash = "journey-search";
    if (!safe || !from || !to || !date || !people) {
      fallback.searchParams.set("search","invalid");
      return noStore(NextResponse.redirect(fallback,303));
    }
    const choice = railBookingChoices({from,to,date,people:Number(people)});
    if (!choice?.partner || !connectedGroundPlan({mode:"train",from,to,date,people})?.target) {
      // Keep exact station IDs for the complete client-side station directory.
      // Unreviewed pairs can show official rail options, never invented links.
      fallback.search = new URLSearchParams({mode:"train",from,to,date,people,railSearch:"1"}).toString();
      return noStore(NextResponse.redirect(fallback,303));
    }
    params = new URL(choice.partner, request.url).searchParams;
  }
  const mode = single(params, "mode");
  const sourcePath = MODES.has(mode as "bus" | "train" | "ferry" | "flight") ? "/" + (mode === "flight" ? "flights" : mode) : "/travel";
  let from = locationSlug(single(params, "from"));
  let to = locationSlug(single(params, "to"));
  const date = single(params, "date");
  const people = single(params, "people");
  if (!mode || !MODES.has(mode as "bus" | "train" | "ferry" | "flight") ||
      !from || !to || from === to || !validDeparture(date) || !people || !/^[1-8]$/.test(people)) {
    const fallback = new URL(sourcePath, request.url);
    fallback.searchParams.set("search", "invalid");
    return noStore(NextResponse.redirect(fallback, 303));
  }

  if(mode!=="flight"){
    const input=readGroundIntent(params);
    const plan=input?connectedGroundPlan(input):null;
    if(!plan?.target)return noStore(NextResponse.redirect(new URL(retainedGroundHref(input),request.url),303));
    if(!plan.target.startsWith("/go/transport/search?"))return noStore(NextResponse.redirect(new URL(plan.target,request.url),303));
    const checked=new URL(plan.target,request.url).searchParams;
    const a=locationSlug(single(checked,"from")),b=locationSlug(single(checked,"to"));
    if(!a||!b||a===b||single(checked,"mode")!==mode)return noStore(NextResponse.redirect(new URL(retainedGroundHref(input),request.url),303));
    from=a;to=b;
  }

  // Fixed, allowlisted host + mode and validated path slugs; no open redirects.
  // 12Go publishes its flight-only route with plural /flights/; keep the
  // public form mode singular while preserving existing bus/train/ferry paths.
  const supplierMode = mode === "flight" ? "flights" : mode;
  const supplier = new URL("/en/" + supplierMode + "/" + from + "/" + to, PROVIDER_ORIGIN);
  supplier.searchParams.set("date", date);
  supplier.searchParams.set("people", people);
  return noStore(NextResponse.redirect(supplier, 303));
}
