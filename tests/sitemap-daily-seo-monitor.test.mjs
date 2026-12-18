import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("sitemap-driven daily SEO monitor checks every indexed candidate not just a static shortlist",()=>{
 const s=read("scripts/monitor-seo.mjs");
 assert.match(s,/https:\/\/www\.gthproglobal\.com/);
 assert.match(s,/sitemap\.xml/);
 assert.match(s,/\[\.\.\.new Set\(\[\.\.\.seedPaths, \.\.\.sitemapPaths\]\)\]/);
 assert.match(s,/const paths = /);
 assert.match(s,/for \(let i = 0; i < paths\.length; i \+= 4\)/);
 assert.match(s,/response\.status !== 200/);
 assert.match(s,/robots\.txt/);
 assert.match(s,/canonical/);
 assert.match(s,/noindex\|nofollow/);
 assert.match(s,/H1 absent in initial server HTML/);
 assert.match(s,/not a guarantee of indexing or ranking/);
});

test("SEO monitors do not mutate pages, fetch private data or falsely claim indexing",()=>{
 const s=read("scripts/monitor-seo.mjs");
 const y=read(".github/workflows/gth-daily-seo-health.yml");
 assert.match(s,/redirect: "manual"/);
 assert.match(s,/signal: AbortSignal\.timeout\(20000\)/);
 assert.doesNotMatch(s,/method:"POST"|method:'POST'|service_role|GEMINI_API_KEY|OPENAI_API_KEY/);
 assert.match(y,/schedule:/);
 assert.match(y,/cron: "20 7 \* \* \*"/);
 assert.match(y,/node scripts\/monitor-seo\.mjs/);
});

test("daily SEO sampling accepts the real-estate property shards advertised by the index",()=>{
 assert.match(read("scripts/monitor-seo.mjs"),/tenders\|properties\|mobility/);
 assert.match(read("scripts/monitor-seo.mjs"),/for \(const u of found\)/);
 assert.match(read("scripts/monitor-seo.mjs"),/canonicalTags\.length !== 1/);
 assert.match(read("scripts/monitor-seo.mjs"),/robots excluded; not requested/);
});

test("daily SEO monitor categorizes six website failure modes without claiming Google indexing status",()=>{
 const s=read("scripts/monitor-seo.mjs");
 for(const category of [
  "robots_blocked","noindex","redirect","http_failure","canonical_mismatch","content_quality",
 ])assert.ok(s.includes('"'+category+'"'),"missing audit category "+category);
 assert.match(s,/response\.headers\.get\("x-robots-tag"\)/);
 assert.match(s,/response\.status >= 300 && response\.status < 400/);
 assert.match(s,/const indexingDiagnostics =/);
 assert.match(s,/publicDisallow\.some/);
 assert.match(s,/INDEXABILITY_SITE_CHECK/);
 assert.match(s,/Google Crawled\/Discovered indexing states require Search Console URL Inspection/);
 assert.doesNotMatch(s,/method:\s*["']POST["']|SUPABASE_SERVICE_ROLE|INDEXING_API_KEY/);
});

test("daily monitor skips unpublished OSM but reports a 404 if advertised",()=>{
 const code=`
 const {nativeRobots}=await import("./scripts/cloudflare-native-robots.mjs");
 const origin="https://www.gthproglobal.com";
 const env={VERCEL_ENV:"production",GTH_PUBLIC_LAUNCH_ENABLED:"true",GTH_CLOUDFLARE_INGRESS:"1",
  GTH_OSM_BULK_SITEMAP_ENABLED:process.argv[1]};
 globalThis.fetch=async input=>{
  const url=new URL(input);
  if(url.origin!==origin)throw Error("Unexpected origin");
  if(url.pathname==="/robots.txt")return nativeRobots(new Request(url),env);
  if(url.pathname==="/sitemap.xml")return new Response("<urlset><url><loc>"+origin+"/</loc></url></urlset>");
  if(url.pathname==="/sitemap-index.xml")return new Response("<sitemapindex><sitemap><loc>"+origin+"/sitemap.xml</loc></sitemap></sitemapindex>");
  if(url.pathname==="/attractions/sitemap.xml"){
   console.log("REQUESTED_OSM_SITEMAP");
   return new Response("Not published",{status:404});
  }
  return new Response('<title>GTH public source-backed guide</title><meta name="description" content="Find verified public travel and destination information in this example."><link rel="canonical" href="'+origin+url.pathname+'"><h1>Public guide</h1>');
 };
 await import("./scripts/monitor-seo.mjs");
 `;
 const run=flag=>spawnSync(process.execPath,["--input-type=module","-e",code,flag],{
  cwd:new URL("../",import.meta.url),encoding:"utf8",timeout:15000,
 });
 const disabled=run("false");
 assert.equal(disabled.status,0,disabled.stdout+disabled.stderr);
 assert.doesNotMatch(disabled.stdout,/REQUESTED_OSM_SITEMAP/);
 const enabled=run("true");
 assert.equal(enabled.status,1,enabled.stdout+enabled.stderr);
 assert.match(enabled.stdout,/REQUESTED_OSM_SITEMAP/);
 assert.match(enabled.stdout+enabled.stderr,/http_failure: 1 .*\/attractions\/sitemap\.xml: HTTP 404/);
});
