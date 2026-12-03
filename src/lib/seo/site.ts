// Canonical origin: Vercel permanently redirects the apex to www.
// Production visibility remains explicitly gated by GTH_PUBLIC_LAUNCH_ENABLED.
export const PREVIEW_ORIGIN = "https://gth-pro.vercel.app";
export const PRIMARY_ORIGIN = "https://www.gthproglobal.com";
export function isPublicLaunch(): boolean {
  return process.env.VERCEL_ENV === "production" &&
    process.env.GTH_PUBLIC_LAUNCH_ENABLED === "true";
}
export function siteOrigin(): string {
  return isPublicLaunch() ? PRIMARY_ORIGIN : PREVIEW_ORIGIN;
}
export function siteUrl(path: string = "/"): string {
  if (!path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(path)) throw new Error("Site path must be root-relative");
  const origin = siteOrigin();
  const result = new URL(path, origin);
  if (result.origin !== origin) throw new Error("Site path must remain on the selected origin");
  return result.toString();
}
export function safeStructuredData(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Collapse a country-qualified URL only when the bare slug is proven to
// identify the same stored record. Unknown/ambiguous records stay separate.
export function destinationCanonicalPath(slug:string,country:string,selectedId:unknown,bareId:unknown):string {
  const base="/destinations/"+encodeURIComponent(slug);
  if(!country)return base;
  const same=typeof selectedId==="string"&&/^[a-f0-9-]{36}$/i.test(selectedId)&&selectedId===bareId;
  return same?base:base+"?country="+encodeURIComponent(country);
}
