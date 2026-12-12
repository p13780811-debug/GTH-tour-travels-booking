import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo/site";
import privateRoutes from "@/lib/seo/private-crawl-routes.json";

export default function robots(): MetadataRoute.Robots {
  const publicLaunch = process.env.VERCEL_ENV === "production" &&
    process.env.GTH_PUBLIC_LAUNCH_ENABLED === "true";

  // Affiliate review bots must be able to see public company, editorial and
  // travel pages even during beta. Indexing still remains DISABLED by the
  // root layout's explicit meta robots tag until public launch is authorised.
  // Keep private app routes out of the crawler discovery surface.
  if (!publicLaunch) {
    return {
      rules: [{ userAgent: "*", allow: "/", disallow: privateRoutes }],
    };
  }
  const result: MetadataRoute.Robots = {
    rules: [{ userAgent: "*", allow: "/", disallow: privateRoutes }],
    sitemap: [siteOrigin() + "/sitemap.xml",siteOrigin() + "/sitemap-index.xml"],
  };
  if (process.env.GTH_OSM_PLACE_PAGES_ENABLED !== "false" && process.env.GTH_OSM_BULK_SITEMAP_ENABLED === "true" && Array.isArray(result.sitemap)) result.sitemap.push(siteOrigin() + "/attractions/sitemap.xml");
  return result;
}
