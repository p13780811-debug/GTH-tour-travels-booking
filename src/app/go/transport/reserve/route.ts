import { NextRequest, NextResponse } from "next/server";
import { resolveFlagshipGroundHandoff } from "@/lib/router/flagshipGroundAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function routeIsAvailable(target: string) {
  try {
    const response = await fetch(target,{
      cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(1600),headers:{Accept:"text/html"},
    });
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const handoff = resolveFlagshipGroundHandoff(request.nextUrl.searchParams,process.env);
  let target: string | URL = new URL("/transport?search=invalid#journey-search",request.url);
  if (handoff) {
    target = handoff.fallback && !await routeIsAvailable(handoff.target) ? handoff.fallback : handoff.target;
  }
  const response = NextResponse.redirect(target,303);
  response.headers.set("Cache-Control","private, no-store, max-age=0");
  response.headers.set("X-Robots-Tag","noindex, nofollow, noarchive");
  response.headers.set("Referrer-Policy","no-referrer");
  return response;
}
