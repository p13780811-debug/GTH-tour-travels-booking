// Trusted Cloudflare request metadata only; never use client-supplied IP/geo headers.
// Approximate city/country only. Do not expose IP address or coordinates.
export function marketplaceGeoResponse(request){
 const url=new URL(request.url);
 if(url.pathname!=="/api/marketplace/geo"||request.method!=="GET"||url.search)return null;
 const geo=request.cf;
 const country=typeof geo?.country==="string"&&/^[A-Z]{2}$/.test(geo.country)?geo.country:"";
 const raw=typeof geo?.city==="string"?geo.city.normalize("NFKC").trim().replace(/\s+/gu," "):"";
 const city=country&&raw.length>=2&&raw.length<=75&&/^[\p{L}\p{M} .’'-]+$/u.test(raw)?raw:"";
 return Response.json({country,city},{headers:{"Cache-Control":"private, no-store","Vary":"*","X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"}});
}
