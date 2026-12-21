// Intake-first launch: reviewed inventory and copied registry discovery are not
// published by this release. The underlying records and tools are preserved.
const estatePages = new Set([
  "/real-estate", "/real-estate/post-property", "/real-estate/profile",
  "/real-estate/tools", "/real-estate/claim-project", "/real-estate/mobile",
  "/real-estate/guides", "/real-estate/market-intelligence", "/real-estate/workspace",
  "/real-estate/admin", "/real-estate/claims-review", "/real-estate/media-review",
]);
const estateApis = new Set([
  "/api/real-estate/submissions", "/api/real-estate/submissions/bulk",
  "/api/real-estate/intelligence", "/api/real-estate/global-registry", "/api/real-estate/workspace",
]);
export function pausedEstatePath(pathname: string): boolean {
  let path: string;
  try {
    path = decodeURIComponent(pathname).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  } catch { return false; }
  if (path.startsWith("/app/property/")) return true;
  if (path.startsWith("/real-estate/")) return !estatePages.has(path);
  if (path.startsWith("/api/real-estate/")) return !estateApis.has(path);
  return path === "/api/upload" || path === "/api/property/lead" ||
    path === "/api/admin/property-revenue" ||
    path.startsWith("/seo-sitemaps/properties/") || path === "/seo-sitemaps/property-images.xml";
}
export function estatePausedResponse() {
  return new Response(null, {status: 404, headers: {"Cache-Control": "private, no-store","X-Robots-Tag":"noindex"}});
}
