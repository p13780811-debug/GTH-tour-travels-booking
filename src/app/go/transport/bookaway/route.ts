import { NextRequest, NextResponse } from "next/server";
import { contextualTransportHref } from "@/lib/router/deepLinkFactory";
import {findBookawayRoute} from "@/lib/travel/bookaway-routes";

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

  const reviewed=findBookawayRoute(mode,from,to);
  if(reviewed){
    const target=new URL(reviewed.path,"https://www.bookaway.com");
    if(target.hostname!=="www.bookaway.com"||target.protocol!=="https:"||target.port||target.username||target.password||target.search||target.hash||!target.pathname.startsWith("/"+reviewed.mode+"/"))return privateResponse(NextResponse.redirect(new URL(contextualTransportHref(params),request.url),303));
    const affiliate=process.env.GTH_BOOKAWAY_AFFILIATE_ID;
    if(affiliate&&/^\d{1,20}$/.test(affiliate)){target.searchParams.set("offer_id","34");target.searchParams.set("aff_id",affiliate);}
    return privateResponse(NextResponse.redirect(target,303));
  }
  return privateResponse(NextResponse.redirect(new URL(contextualTransportHref(params),request.url),303));
}
