import { activeApprovedKlookPromos } from "@/lib/travel/approved-klook-promos";
import { flightPartnerPrograms } from "@/lib/flights/partners";
import { HOTEL_BOOKING_ORIGIN } from "@/lib/travel/hotel-whitelabel";
import { GETYOURGUIDE_PARTNER_ID } from "@/lib/travel/cruise-provider-search";

export const dynamic = "force-dynamic";

const paths = new Map<string, string>(flightPartnerPrograms.map(program => [program.slug, program.destination]));
paths.set("klook", "/api/travel/klook-deals");
paths.set("nuitee", HOTEL_BOOKING_ORIGIN + "/");
paths.set("12go", "/go/transport");
const guide = new URL("https://www.getyourguide.com/");
guide.searchParams.set("partner_id", GETYOURGUIDE_PARTNER_ID);
paths.set("getyourguide", guide.href);

function readOffers(config: string | undefined, now: number) {
  let configured: unknown = [];
  if (config && config.length <= 12_000) {
    try { configured = JSON.parse(config); } catch { /* Use the reviewed in-repo offers. */ }
  }
  const rows: unknown[] = [
    ...(Array.isArray(configured) ? configured.slice(0, 40) : []),
    ...activeApprovedKlookPromos(now).map(promo => ({ ...promo, provider: "klook" })),
  ];
  const seen = new Set<string>();
  const text = (value: unknown, max: number): value is string =>
    typeof value === "string" && !!value.trim() && value.length <= max && !/[\x00-\x1F\x7F]/.test(value);
  return rows.flatMap(row => {
    if (!row || typeof row !== "object") return [];
    const { id, provider, code, title, discountLabel, conditions, approvedAtUtc, expiresAtUtc } = row as Record<string, unknown>;
    const href = typeof provider === "string" ? paths.get(provider) : undefined;
    const expires = typeof expiresAtUtc === "string" ? Date.parse(expiresAtUtc) : NaN;
    if (!href || !text(id, 40) || !/^[a-z0-9-]+$/.test(id) || seen.has(id) || !text(code, 32) || !/^[-A-Z0-9]{3,32}$/.test(code) ||
        !text(title, 100) || !text(discountLabel, 60) || !text(conditions, 240) ||
        !(typeof approvedAtUtc === "string" && Date.parse(approvedAtUtc) <= now && now < expires)) return [];
    seen.add(id);
    return [{ id, title, discountLabel, conditions, code, expiresAtUtc: new Date(expires).toISOString(), href }];
  }).slice(0, 12);
}

export async function GET(request: Request) {
  if (new URL(request.url).search) return new Response(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  const publicRequest = !request.headers.has("authorization") && !request.headers.has("cookie");
  const cache = publicRequest ? (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default : undefined;
  const key = new Request(request.url);
  try {
    const hit = await cache?.match(key);
    if (hit) return hit;
  } catch { /* Return current configured offers. */ }

  const now = Date.now();
  const offers = readOffers(process.env.GTH_APPROVED_PARTNER_OFFERS_JSON, now);
  const expiry = Math.min(now + 12 * 3600_000, ...offers.map(offer => Date.parse(offer.expiresAtUtc)));
  const ttl = Math.max(0, Math.floor((expiry - now) / 1000));
  const result = Response.json({ offers }, { headers: {
    "Cache-Control": publicRequest ? "public, max-age=0, s-maxage=" + ttl : "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  } });
  if (ttl > 0) {
    try { await cache?.put(key, result.clone()); } catch { /* Cache failure must not hide the offers. */ }
  }
  return result;
}
