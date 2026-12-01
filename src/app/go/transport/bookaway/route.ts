import { NextRequest, NextResponse } from "next/server";
import { transportDeepLink, contextualTransportHref } from "@/lib/router/deepLinkFactory";
import { transportRoutes } from "@/lib/travel/transport-console-data";

/**
 * Optional Bookaway handoff, intentionally separate from the production 12Go
 * search route. Bookaway affiliate links are not live inventory/search APIs.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function single(params: URLSearchParams, key: string): string | null {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] : null;
}

function validDeparture(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    return false;
  }
  const now = Date.now();
  return time >= now - 2 * 86400_000 && time <= now + 400 * 86400_000;
}

function privateResponse(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = single(params, "mode");
  const from = single(params, "from");
  const to = single(params, "to");
  const date = single(params, "date");
  const people = single(params, "people");

  if ([...params.keys()].some(key=>!["mode","from","to","date","people","currency","locale"].includes(key)||params.getAll(key).length!==1) || !mode || !from || !to || !validDeparture(date) ||
      !people || !/^[1-8]$/.test(people)) {
    const page = mode === "bus" || mode === "train" || mode === "ferry" ? "/" + mode
      : mode === "flight" ? "/flights" : "/travel";
    const recovery = new URL(page, request.url);
    recovery.searchParams.set("search", "invalid");
    return privateResponse(NextResponse.redirect(recovery, 303));
  }

  // Bookaway's reviewed affiliate contract cannot forward date/people.
  // Prefer the existing full-route 12Go handoff instead of a partial booking link.
  const journey=transportDeepLink(params);
  const local = new URL(contextualTransportHref(params),request.url);
  // Never synthesize an alternative supplier route from a Bookaway-only listing.
  // An exact existing source route is necessary; date/guest prefill remains best effort.
  const reviewed = journey && transportRoutes.some(route=>route.source===new URL(journey.fallback).origin+new URL(journey.fallback).pathname);
  return privateResponse(NextResponse.redirect(reviewed&&!params.has("currency")&&!params.has("locale")?journey.fallback:local.href,303));
}
