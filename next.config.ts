import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  // Only the isolated Cloudflare build experiment externalizes the duplicated
  // Supabase SDK. OpenNext must still bundle the real runtime implementation.
  // OpenNext resolves the local codec's static workerd WASM entrypoint.
  serverExternalPackages: ["@gth/media-codec",
    ...(typeof process !== "undefined" && process.env.GTH_CLOUDFLARE_EXTERNALS_PROBE === "1" ? ["@supabase/supabase-js"] : [])],
  // The local package is installed as a symlink. Trace the conditional WASM
  // entry and resources explicitly for the server upload/dossier routes.
  outputFileTracingIncludes: {
    "/api/**": ["./packages/media-codec/**/*", "./node_modules/@jsquash/jpeg/codec/**/*", "./node_modules/@jsquash/png/codec/**/*", "./node_modules/@jsquash/webp/codec/**/*"],
  },
  outputFileTracingExcludes: {
    "/*": ["./docs/**/*", "./tests/**/*", "./.github/**/*"],
  },
  // Public editorial URL compatibility. A former /tender/guides link must not
  // fall through to the protected /tender/[id] UUID route.
  async redirects() {
    // Legacy hotel search links often carried ?city=Kolkata without a mode.
    // Do not treat a plain city/name as a request to open our non-bookable
    // public directory. Preserve the original query while selecting the
    // existing Nuitee supplier booking widget. Explicit view=directory stays.
    const bookingKeys=["city","destination","name","country"];
    const bookingRedirects=bookingKeys.map(key=>({
      source:"/hotels",
      has:[{type:"query" as const,key}],
      missing:[{type:"query" as const,key:"view"}],
      destination:"/hotels?view=booking",
      permanent:false,
    }));
    return [
      // Preserve the existing www canonical origin after DNS moves off Vercel.
      {source:"/:path*",has:[{type:"host",value:"gthproglobal.com"}],destination:"https://www.gthproglobal.com/:path*",permanent:true},
      // Legacy public policy links are not canonical pages. Redirect rather than
      // serving duplicate legal content or letting old crawlers hit a 404.
      {source:"/privacy",destination:"/privacy-policy",permanent:true},
      {source:"/terms",destination:"/terms-and-conditions",permanent:true},
      {source:"/tender/guides",destination:"/knowledge/tenders",permanent:true},
      ...bookingRedirects,
    ];
  },
  images: {
    // Serve original supplier images and pre-compressed static assets on Workers.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
    ],
  },
};

export default nextConfig;
