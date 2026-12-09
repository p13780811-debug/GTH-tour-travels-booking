import { NextResponse } from "next/server";
import { resolveTransportRedirect } from "@/lib/router/deepLinkFactory";
import {resolveModeAwareLegacyTransport} from "@/lib/travel/connected-transport-search";

/**
 * 12Go approved the GTH PRO White Label on 4 November 2026.
 * Partner SSL issuance is independent of Vercel and may still be pending.
 * The approved affiliate checkout remains available while TLS is not ready.
 *
 * Only these fixed trusted destinations are ever used. No inbound URL, path,
 * query parameter, credentials or arbitrary redirect targets are forwarded.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One-click booking entry: auto-select approved White Label after valid HTTPS activates. */
export async function GET(request:Request) {
  const target=await resolveModeAwareLegacyTransport(request.url,resolveTransportRedirect);
  const response = NextResponse.redirect(target, 307);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}
