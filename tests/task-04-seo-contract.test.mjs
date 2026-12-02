import test from "node:test";
import assert from "node:assert/strict";
import {siteUrl,siteOrigin,destinationCanonicalPath} from "../src/lib/seo/site.ts";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
const a="11111111-1111-4111-8111-111111111111",b="22222222-2222-4222-8222-222222222222";
test("canonical collapse requires matching stored identity, not an inferred country",()=>{
 assert.equal(destinationCanonicalPath("london","United Kingdom",a,a),"/destinations/london");
 assert.equal(destinationCanonicalPath("london","Canada",b,a),"/destinations/london?country=Canada");
 assert.equal(destinationCanonicalPath("london","United Kingdom",a,null),"/destinations/london?country=United%20Kingdom");
 assert.equal(destinationCanonicalPath("london","",null,null),"/destinations/london");
 assert.equal(destinationCanonicalPath("london","Canada",null,null),"/destinations/london?country=Canada");
});
test("canonical origin cannot escape through backslashes or authority paths",()=>{
 assert.equal(new URL(siteUrl("/destinations/london")).origin,siteOrigin());
 for(const path of ["//example.invalid/x","/\\example.invalid/x","/\t/example.invalid","https://example.invalid/x"])assert.throws(()=>siteUrl(path));
});
test("actual monitor rejects excluded sitemap URLs before fetching and accepts mobility shards",()=>{
 const code=`
 const origin="https://www.gthproglobal.com";
 const loc=path=>"<url><loc>"+origin+path+"</loc></url>";
 const xml=paths=>"<urlset>"+paths.map(loc).join("")+"</urlset>";
 const privatePath="/app/private-fixture";
 globalThis.fetch=async input=>{
  const path=new URL(input).pathname;
  if(path===privatePath)throw Error("PRIVATE_REQUEST_ATTEMPTED");
  if(path==="/robots.txt")return new Response("User-agent: *\\nDisallow: /app\\nSitemap: "+origin+"/sitemap.xml\\nSitemap: "+origin+"/sitemap-index.xml");
  if(path==="/sitemap.xml")return new Response(xml(["/mobility/mumbai"]));
  if(path==="/sitemap-index.xml")return new Response("<sitemapindex><sitemap><loc>"+origin+"/seo-sitemaps/mobility/0.xml</loc></sitemap></sitemapindex>");
  if(path==="/seo-sitemaps/mobility/0.xml")return new Response(xml(["/mobility/mumbai","/mobility/london",privatePath,"/mobility/paris"]));
  return new Response('<title>Source-backed public city guide</title><meta name="description" content="A public destination guide with transport information and independently reviewed source links."><link rel="canonical" href="'+origin+(path==="/"?"/":path)+'"><h1>Public guide</h1>');
 };
 await import("./scripts/monitor-seo.mjs");
 `;
 const run=spawnSync(process.execPath,["--input-type=module","-e",code],{encoding:"utf8",timeout:15000});
 assert.equal(run.status,1,run.stdout+run.stderr);
 assert.match(run.stdout,/PASS SEO \/mobility\/london/);
 assert.match(run.stderr,/invalid or excluded listed URL/);
 assert.doesNotMatch(run.stdout+run.stderr,/PRIVATE_REQUEST_ATTEMPTED|invalid shard URL/);
});
test("approved index inventory retains mobility and property shards",()=>{
 const paths=JSON.parse(readFileSync("src/lib/seo/verified-sitemap-index.json","utf8"));
 assert.equal(paths.length,new Set(paths).size);
 assert.equal(paths.filter(p=>p.startsWith("/seo-sitemaps/mobility/")).length,39);
 assert.ok(paths.some(p=>p.startsWith("/seo-sitemaps/properties/")));
});
