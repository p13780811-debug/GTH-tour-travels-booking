import { htmlCacheEntry } from "./cloudflare-public-html-cache.mjs";

const landings = new Set(["/", "/hotels", "/real-estate", "/tours", "/activities", "/tender"]);
const tracking = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]);

/** Campaign parameters remain in the address bar for analytics. Only an eligible
 * anonymous HTML render may share the clean route's regional cache entry. */
export function publicLandingRequest(request, env, version) {
  const url = new URL(request.url);
  if (!url.search || url.origin !== "https://www.gthproglobal.com" || !landings.has(url.pathname)
      || url.search.length > 600 || request.method !== "GET") return request;
  const seen = new Set();
  for (const [key, value] of url.searchParams) {
    if (!tracking.has(key) || seen.has(key) || !/^[A-Za-z0-9_.~ -]{1,100}$/.test(value)) return request;
    seen.add(key);
  }
  if (!seen.size) return request;
  url.search = "";
  const clean = new Request(url, { method: request.method, headers: request.headers, redirect: request.redirect,
    signal: request.signal, cf: request.cf });
  return htmlCacheEntry(clean, env, version) ? clean : request;
}
