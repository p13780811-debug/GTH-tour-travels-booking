import { createRelayRequest, THALI_ORIGIN, THALI_PUBLIC_ORIGINS } from "./thali-edge-protocol.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:" && THALI_PUBLIC_ORIGINS.includes("https://" + url.host)) {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (!THALI_PUBLIC_ORIGINS.includes(url.origin)) return new Response("Not found", { status: 404 });
    if (!env.THALI_EDGE_PRIVATE_KEY) return new Response("Temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
    try {
      const upstream = await createRelayRequest(request, env.THALI_EDGE_PRIVATE_KEY);
      const response = await fetch(upstream, { redirect: "manual" });
      const headers = new Headers(response.headers);
      const location = headers.get("location");
      if (location) {
        const target = new URL(location, THALI_ORIGIN);
        if (target.origin === THALI_ORIGIN) headers.set("location", url.origin + target.pathname + target.search + target.hash);
      }
      for (const name of [...headers.keys()]) if (name.startsWith("x-thali-edge-")) headers.delete(name);
      if (url.hostname.endsWith(".workers.dev")) headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    } catch {
      return new Response("Temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  },
};
