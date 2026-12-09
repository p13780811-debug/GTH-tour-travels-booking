import { NextRequest, NextResponse } from "next/server";
import { resolveFlagshipGroundHandoff } from "@/lib/router/flagshipGroundAdapter";
import {connectedGroundPlan,readGroundIntent,retainedGroundHref} from "@/lib/travel/connected-transport-search";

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
  const params=request.nextUrl.searchParams;
  const mode=params.get("mode");
  if((mode==="train"||mode==="bus"||mode==="ferry")&&!params.has("option")){
    const input=readGroundIntent(params),plan=input?connectedGroundPlan(input):null;
    return new NextResponse(null,{status:303,headers:{Location:plan?.target??retainedGroundHref(input),"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer"}});
  }
  const handoff = resolveFlagshipGroundHandoff(params,process.env);
  let target = "/transport?search=invalid#journey-search";
  if (handoff) {
    target = handoff.fallback && !await routeIsAvailable(handoff.target) ? handoff.fallback : handoff.target;
  }
  const response = new NextResponse(null,{ status:303, headers:{Location:target} });
  response.headers.set("Cache-Control","private, no-store, max-age=0");
  response.headers.set("X-Robots-Tag","noindex, nofollow, noarchive");
  response.headers.set("Referrer-Policy","no-referrer");
  return response;
}
