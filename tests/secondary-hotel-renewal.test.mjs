import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {renew,planHubs,selectCandidates,verifyCandidatePhotos,SECONDARY} from "../scripts/renew-secondary-hotel-catalog.mjs";
const rows=JSON.parse(await readFile(new URL("../public/reference/worldwide-airports.json",import.meta.url),"utf8"));
const plan=planHubs(rows);
const env={GTH_NUITEE_CONTENT_ONLY_APPROVED:"1",GTH_SECONDARY_SUPABASE_URL:SECONDARY,GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY:"sb_secret_fixture",NUITEE_PRODUCTION_API_KEY:"fixture-key"};
const fixed=Date.parse("2026-12-11T00:00:00Z");
const fixture=(h,i)=>({id:"lp"+(10000+i).toString(16)+"a",name:"Fixture hotel "+i,city:h.city,country:h.country,address:"Fixture",main_photo:"https://static.cupid.travel/hotels/"+i+".jpg",stars:4,latitude:h.lat,longitude:h.lon});
test("offline plan resolves 18 local hubs without network or credentials",async()=>{
 assert.equal(plan.length,18);assert.equal(new Set(plan.map(x=>x.country+":"+x.key)).size,18);
 const result=await renew({rows,fetcher:()=>{throw Error("Unexpected network");}});
 assert.equal(result.planned,18);assert.equal(result.supplierRequests,0);
 await assert.rejects(renew({rows,apply:true,env:{...env,GTH_SECONDARY_SUPABASE_URL:"https://primary.supabase.co"},fetcher:()=>{throw Error("Unexpected network");}}),/Secondary project only/);
 await assert.rejects(renew({rows,apply:true,env:{...env,GTH_NUITEE_CONTENT_ONLY_APPROVED:"0"},fetcher:()=>{throw Error("Unexpected network");}}),/approval required/);
});
test("metadata identity rejects invalid city, duplicate photo, nonapproved hosts and distant properties",()=>{
 const h=plan[0],a=fixture(h,1);
 assert.equal(selectCandidates({data:[a,{...fixture(h,2),main_photo:a.main_photo},{...fixture(h,3),city:"Osaka"},{...fixture(h,4),main_photo:"https://127.0.0.1/a.jpg"},{...fixture(h,5),latitude:0,longitude:0}]},h).length,1);
});
test("pilot limits fail closed before any request and cap live city reservations", async () => {
 const calls = [];
 const denyNetwork = () => { throw Error("Unexpected network request"); };
 for (const cityLimit of [0, -1, "1.5", 19, "", "1e1", " 1", "2;exit"]) {
  await assert.rejects(renew({rows, cityLimit, apply:true, env, fetcher:denyNetwork}), /City limit/);
 }
 const dry = await renew({rows, cityLimit:"15", fetcher:denyNetwork});
 assert.equal(dry.planned, 15);
 const live = await renew({rows, env, apply:true, cityLimit:2, fetcher:async(input, init) => {
  const url = new URL(input);
  assert.equal(url.origin, SECONDARY);
  if (url.pathname.endsWith("/gth_hotel_content_snapshots")) return Response.json([]);
  assert.equal(url.pathname, "/rest/v1/rpc/reserve_gth_hotel_catalog_refresh");
  calls.push(JSON.parse(init.body).p_city_key);
  return Response.json(false);
 }});
 assert.deepEqual(calls, ["tokyo", "mumbai"]);
 assert.equal(live.skipped, 2);
 assert.equal(live.supplierRequests, 0);
});
test("a 200 HTML error with an image MIME type is excluded", async () => {
 const candidates = selectCandidates({data:[fixture(plan[0],1)]}, plan[0]);
 const result = await verifyCandidatePhotos(candidates, async () =>
  new Response("<html>Error</html>", {headers:{"content-type":"image/jpeg"}}));
 assert.equal(result.checked, 1);
 assert.deepEqual(result.profiles, []);
});
test("lease, exact metadata endpoint, bounded photo checks and preserve previous on failure",async()=>{
 const leases=new Set(),writes=[],calls=[];
 const h=plan[0],existing={country_code:h.country,city_key:h.key,checked_at:"2026-11-01T00:00:00Z",profiles:Array(8).fill({})};
 const fetcher=async(input,init)=>{
  const u=new URL(input);calls.push(u.href);
  if(u.origin===SECONDARY){
   if(u.pathname.endsWith("/snapshots"))throw Error("Unexpected path");
   if(u.pathname.endsWith("/rpc/reserve_gth_hotel_catalog_refresh")){
    const p=JSON.parse(init.body),k=p.p_country+":"+p.p_city_key;
    if(leases.has(k))return Response.json(false);
    leases.add(k);return Response.json(true);
   }
   if(u.pathname.endsWith("/gth_hotel_content_snapshots")){
    if(init.method==="POST"){writes.push(JSON.parse(init.body));return new Response(null,{status:201});}
    return Response.json([existing]);
   }
  }
  if(u.origin==="https://api.liteapi.travel"){
   assert.equal(u.pathname,"/v3.0/data/hotels");assert.equal(init.method,"GET");assert.equal(u.searchParams.get("limit"),"24");assert.equal(u.searchParams.has("placeId"),false);
   const hub=plan.find(x=>x.city===u.searchParams.get("cityName")&&x.country===u.searchParams.get("countryCode"));
   if(hub.iata==="GOI")return new Response(null,{status:429});
   return Response.json({data:Array.from({length:8},(_,i)=>fixture(hub,i))});
  }
  assert.equal(u.hostname,"static.cupid.travel");assert.equal(init.headers["X-API-Key"],undefined);
  if(u.pathname.endsWith("/0.jpg"))return new Response(null,{status:404});
  return new Response(new Uint8Array([255,216,255,0]),{headers:{"content-type":"image/jpeg"}});
 };
 const result=await renew({rows,env,apply:true,fetcher,now:()=>fixed,sleep:async()=>{}});
 assert.equal(result.supplierRequests,3);assert.equal(result.written,1);assert.equal(result.profiles,7);assert.equal(result.stopped,true);
 assert.equal(writes[0].city,"Mumbai");assert.equal(writes[0].profiles.some(x=>x.image.endsWith("/0.jpg")),false);
 assert.equal(writes.some(x=>x.city==="Tokyo"),false);
 assert.equal(leases.size,3);
 const again=await renew({rows,env,apply:true,fetcher:async(input,init)=>{
  const u=new URL(input);if(u.hostname==="api.liteapi.travel")return new Response(null,{status:429});
  return fetcher(input,init);
 },now:()=>fixed,sleep:async()=>{}});
 assert.equal(again.skipped,3);assert.equal(again.supplierRequests,1);
 assert.ok(calls.every(u=>!u.includes("/data/places")&&!u.includes("priceIndex")&&!u.includes("publicPrices")));
});

// The owner-approved renewal workflow must not open the generic deployment boundary.
test("secondary renewal is narrowly reviewed; privileged or unrelated workflow edits remain blocked",async()=>{
 const {isProtectedPath,isAuthorizedSecondaryRenewal}=await import("../scripts/check-connected-travel-boundaries.mjs");
 const path=".github/workflows/gth-secondary-hotel-catalog.yml";
 const source=await readFile(new URL("../"+path,import.meta.url),"utf8");
 assert.equal(isProtectedPath(path),true);
 assert.equal(isAuthorizedSecondaryRenewal(path,source),true);
 for(const other of [".github/workflows/gth-reusable-cloudflare-release.yml",".github/workflows/cloudflare-open-pr-preview.yml","src/app/globals.css","src/lib/security/auth.ts","supabase/migrations/example.sql"]){
  assert.equal(isProtectedPath(other),true);
  assert.equal(isAuthorizedSecondaryRenewal(other,source),false);
 }
 for(const changed of [
  source.replace("contents: read","contents: write"),
  source.replace("refs/heads/main","refs/heads/other"),
  source.replace("schedule:","push:"),
  source.replace("tywrjpivrwvrkugwfera.supabase.co","primary.supabase.co"),
  source.replace("GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY }}","SUPABASE_SERVICE_ROLE_KEY }}"),
  source.replace("node scripts/renew-secondary-hotel-catalog.mjs --apply","echo bypass && node scripts/renew-secondary-hotel-catalog.mjs --apply"),
  source+"\n      - run: arbitrary-command\n",
  ""
 ])assert.equal(isAuthorizedSecondaryRenewal(path,changed),false);
});

test("renewal retains documented property classification within the same content request",()=>{
 const h=plan[0];const items=selectCandidates({data:[{...fixture(h,1),hotelTypeId:206},{...fixture(h,2),hotelTypeId:"201"},{...fixture(h,3),hotelTypeId:-1}]},h);
 assert.equal(items.length,3);assert.equal(items[0].hotelTypeId,206);assert.equal(items[1].hotelTypeId,undefined);assert.equal(items[2].hotelTypeId,undefined);
});
