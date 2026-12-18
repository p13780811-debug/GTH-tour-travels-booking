import privateRoutes from "../src/lib/seo/private-crawl-routes.json" with {type:"json"};
const ORIGIN="https://www.gthproglobal.com";
export function nativeRobots(request,env){
 const url=new URL(request.url);
 if(url.origin!==ORIGIN||url.pathname!=="/robots.txt"||url.search||
    !["GET","HEAD"].includes(request.method)||env.GTH_CLOUDFLARE_INGRESS!=="1"||
    env.VERCEL_ENV!=="production"||env.GTH_PUBLIC_LAUNCH_ENABLED!=="true")return null;
 const lines=["User-agent: *","Allow: /",...privateRoutes.map(path=>"Disallow: "+path),"",
   "Sitemap: "+ORIGIN+"/sitemap.xml","Sitemap: "+ORIGIN+"/sitemap-index.xml"];
 // Match the bulk sitemap route; detail-page availability alone is not publication.
 if(env.GTH_OSM_PLACE_PAGES_ENABLED!=="false"&&env.GTH_OSM_BULK_SITEMAP_ENABLED==="true")lines.push("Sitemap: "+ORIGIN+"/attractions/sitemap.xml");
 return new Response(request.method==="HEAD"?null:lines.join("\n")+"\n",{
  status:200,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=300",
  "X-Content-Type-Options":"nosniff","X-GTH-Robots":"native"}
 });
}
