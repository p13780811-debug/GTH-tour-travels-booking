import test from "node:test";
import assert from "node:assert/strict";
import {nativeRobots} from "../scripts/cloudflare-native-robots.mjs";
import privateRoutes from "../src/lib/seo/private-crawl-routes.json" with {type:"json"};
const env={GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"production",GTH_PUBLIC_LAUNCH_ENABLED:"true"};
const origin="https://www.gthproglobal.com";
test("production robots is native, preserves exclusions and canonical sitemap URLs",async()=>{
 const r=nativeRobots(new Request(origin+"/robots.txt"),env);
 assert.equal(r.status,200);
 assert.equal(r.headers.get("x-gth-robots"),"native");
 assert.match(r.headers.get("content-type"),/^text\/plain/);
 const body=await r.text();
 assert.deepEqual(body.split("\n").filter(l=>l.startsWith("Disallow: ")).map(l=>l.slice(10)),privateRoutes);
 assert.ok(body.includes("User-agent: *\nAllow: /\n"));
 for(const path of ["/sitemap.xml","/sitemap-index.xml"])assert.ok(body.includes("Sitemap: "+origin+path+"\n"));
 assert.equal(await nativeRobots(new Request(origin+"/robots.txt",{method:"HEAD"}),env).text(),"");
});
test("preview, wrong host, writes and nonrobots routes never use production robots",()=>{
 for(const url of [origin+"/robots.txt?x=1",origin+"/app","https://preview.example.com/robots.txt","https://gthproglobal.com/robots.txt"])assert.equal(nativeRobots(new Request(url),env),null);
 assert.equal(nativeRobots(new Request(origin+"/robots.txt",{method:"POST"}),env),null);
 for(const override of [{VERCEL_ENV:"preview"},{GTH_PUBLIC_LAUNCH_ENABLED:"false"},{GTH_CLOUDFLARE_INGRESS:"0"}])assert.equal(nativeRobots(new Request(origin+"/robots.txt"),{...env,...override}),null);
});
test("OSM sitemap discovery requires explicit bulk publishing, independently of enabling detail pages",async()=>{
 const cases=[
  [{},false],
  [{GTH_OSM_PLACE_PAGES_ENABLED:"true"},false],
  [{GTH_OSM_BULK_SITEMAP_ENABLED:"false"},false],
  [{GTH_OSM_BULK_SITEMAP_ENABLED:"1"},false],
  [{GTH_OSM_BULK_SITEMAP_ENABLED:"true"},true],
  [{GTH_OSM_BULK_SITEMAP_ENABLED:"true",GTH_OSM_PLACE_PAGES_ENABLED:"false"},false],
 ];
 for(const [override,advertised] of cases){
  const response=nativeRobots(new Request(origin+"/robots.txt"),{...env,...override});
  const sitemaps=(await response.text()).split("\n").filter(line=>line.startsWith("Sitemap: "));
  assert.deepEqual(sitemaps,["/sitemap.xml","/sitemap-index.xml",
   ...(advertised?["/attractions/sitemap.xml"]:[])].map(path=>"Sitemap: "+origin+path),JSON.stringify(override));
 }
});
