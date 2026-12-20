import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";

const load=loadTenderTs;
const cache=load("src/lib/security/public-edge-cache.ts");
const city=load("src/lib/mobility/city.ts",{"./currencies":load("src/lib/mobility/currencies.ts")});
const stadiums=load("src/lib/travel/stadiums.ts");
const hotelWhiteLabel=load("src/lib/travel/hotel-whitelabel.ts",{}, {atob,btoa});
const hotelRouting=load("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":hotelWhiteLabel},{atob,btoa});
const audience=load("src/lib/tender/native-audience.ts");
const nativeTender=load("scripts/cloudflare-native-tender.mjs",{"../src/lib/security/rate-limit.ts":{enforceRateLimit:async()=>{}},"../src/lib/tender/native-audience.ts":audience});
const deps={
 "../src/lib/supabase/travel-public-config.ts":load("src/lib/supabase/travel-public-config.ts",{}, {atob}),
 "./cloudflare-native-tender.mjs":nativeTender,
 "../src/lib/security/public-edge-cache.ts":{publicReadCacheKey:cache.publicReadCacheKey,readPublicEdgeCache:async()=>null,storePublicEdgeCache:async(_request,response)=>response},
 "../src/lib/mobility/city.ts":city,
 "../src/lib/travel/osmCountryCodes.ts":load("src/lib/travel/osmCountryCodes.ts"),
 "../src/lib/mobility/traffic.ts":load("src/lib/mobility/traffic.ts"),
 "../src/lib/real-estate/registry-search.ts":load("src/lib/real-estate/registry-search.ts"),
 "../src/lib/real-estate/property-seo.ts":load("src/lib/real-estate/property-seo.ts"),
 "../src/lib/travel/stadiums.ts":stadiums,
 "../src/lib/travel/stadium-concierge.ts":load("src/lib/travel/stadium-concierge.ts",{"./hotel-routing":hotelRouting}),
};
const env={GTH_CLOUDFLARE_INGRESS:"1",NEXT_PUBLIC_SUPABASE_URL:"https://fixture.supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_publishable_fixture_only"};
const req=(path,init)=>new Request("https://preview.example.com"+path,init);
const make=fetch=>load("scripts/cloudflare-native-public-reads.mjs",deps,{fetch,atob,Headers,crypto:webcrypto}).nativePublicRead;
test("native reads allow only anonymous public GETs and fail closed for privileged keys",async()=>{
 let calls=0;
 const run=make(async()=>{calls++;return Response.json([])});
 for(const request of [req("/api/mobility/traffic?city=mumbai",{method:"POST"}),req("/api/real-estate/registry-preview?q=Mumbai",{headers:{Authorization:"Bearer private"}}),req("/api/real-estate/registry-preview?q=Mumbai&q=Delhi"),req("/api/tender/workspaces"),req("/api/mobility/cities?q=Mumbai&other=x"),req("/api/mobility/cities?q=Mumbai",{headers:{Cookie:"session=private"}})])assert.equal(await run(request,env),null);
 assert.equal(await run(req("/api/mobility/cities?q=Mumbai"),{...env,NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_secret_fixture"}),null);
 assert.equal(await run(req("/api/mobility/cities?q=Mumbai"),{...env,NEXT_PUBLIC_SUPABASE_URL:"https://example.org"}),null);
 assert.equal(calls,0);
});
test("native mobility uses bounded anonymous catalog reads and filters expired community reports",async()=>{
 const run=make(async(input,init)=>{
  const url=new URL(input);assert.equal(url.hostname,"fixture.supabase.co");assert.equal(init.headers.apikey,env.NEXT_PUBLIC_SUPABASE_ANON_KEY);assert.equal(init.headers.Authorization,undefined);
  if(url.pathname.endsWith("/destinations")){
   assert.equal(url.searchParams.get("name"),"ilike.mumbai%");assert.equal(url.searchParams.get("is_active"),"is.true");assert.equal(url.searchParams.get("limit"),"15");
   return Response.json([{name:"Mumbai",slug:"mumbai",country:"India",country_code:"IN"}]);
  }
  assert.equal(url.pathname,"/rest/v1/rpc/mobility_traffic_feed");assert.deepEqual(JSON.parse(init.body),{p_city:"mumbai"});
  return Response.json({zones:[{id:"dadar"}],reports:[{id:"old",expiresAt:"2000-01-01T00:00:00Z"},{id:"fresh",expiresAt:"2099-01-01T00:00:00Z"}]});
 });
 const cities=await (await run(req("/api/mobility/cities?q=Mumbai"),env)).json();assert.equal(cities.degraded,false);assert.equal(cities.cities.length,1);assert.equal(cities.cities[0].slug,"mumbai");
 const traffic=await (await run(req("/api/mobility/traffic?city=mumbai"),env)).json();assert.deepEqual(traffic.reports.map(r=>r.id),["fresh"]);
});
test("native registry keeps source filters, anonymous projection, and bounded pulse lookup",async()=>{
 const run=make(async(input,init)=>{
  const url=new URL(input);
  if(url.pathname.endsWith("/gth_registry_projects")){
   assert.equal(url.searchParams.get("order"),"featured_until.desc.nullslast,slug.asc");assert.equal(url.searchParams.get("source_type"),"in.(registry,rera)");assert.equal(url.searchParams.get("ingestion_source"),"ilike.%maharera%");assert.equal(url.searchParams.get("limit"),"35");assert.match(url.searchParams.get("or"),/title\.ilike\.%Mumbai%/);
   return Response.json([{id:1,slug:"public-project",title:"Public project",rera_id:"P12345678901",developer:null,builder_name:"Public developer",city:null,district:"Mumbai",private_email:"private"},{id:2,slug:"archived-project",title:"Archived project",rera_id:"P12345678902",status:"archived"}]);
  }
  assert.equal(url.pathname,"/rest/v1/rpc/gth_read_infra_pulse");assert.deepEqual(JSON.parse(init.body),{p_property_ids:[1]});return Response.json([]);
 });
 const response=await run(req("/api/real-estate/registry-preview?q=Mumbai"),env);assert.equal(response.headers.get("cache-control"),"no-store");const body=await response.json();assert.equal(body.items.length,1);assert.equal(body.items[0].developer,"Public developer");assert.equal(body.items[0].city,"Mumbai");assert.equal(body.items[0].private_email,undefined);
});
test("native concierge preserves both geographic bounds and ranks actual nearby records",async()=>{
 const run=make(async(input)=>{
  const url=new URL(input);assert.equal(url.pathname,"/rest/v1/hotel_catalog");assert.equal(url.searchParams.getAll("latitude").length,2);assert.equal(url.searchParams.getAll("longitude").length,2);assert.equal(url.searchParams.get("limit"),"300");
  return Response.json([{name:"Near",latitude:18.9389,longitude:72.8258,source_url:"https://www.openstreetmap.org/node/1"},{name:"Far",latitude:19.4,longitude:73,source_url:"https://www.openstreetmap.org/node/2"}]);
 });
 const response=await run(req("/api/stadiums/concierge?venue=wankhede-stadium"),env);const body=await response.json();assert.equal(body.hotels.length,1);assert.equal(body.hotels[0].name,"Near");assert.equal(body.hotels[0].distanceKm,0);assert.equal(body.bookingUrl,"/api/hotels/booking?city=Mumbai&country=IN");
 const fail=make(async()=>new Response(null,{status:503}));assert.equal(await fail(req("/api/stadiums/concierge?venue=wankhede-stadium"),env),null);
});

test("cold Tender native ingress uses one anonymous bounded REST request with exact count",async()=>{
 let calls=0;
 const run=make(async(url,init)=>{
  calls++;
  assert.equal(new URL(url).pathname,"/rest/v1/tenders");
  assert.equal(new URL(url).searchParams.get("country_code"),"eq.IN");
  assert.equal(new URL(url).searchParams.get("limit"),"12");
  assert.equal(init.headers.Prefer,"count=exact");
  assert.equal(init.headers.apikey,env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  assert.equal(init.headers.Authorization,undefined);
  return Response.json([],{headers:{"Content-Range":"*/0"}});
 });
 const response=await run(req("/api/tender?scope=world&country=IN"),env);
 assert.equal(response.status,200);
 assert.equal(response.headers.get("X-GTH-Edge-Read"),"native-tender");
 assert.equal((await response.json()).total,0);
 assert.equal(calls,1);
 assert.equal(await run(req("/api/tender?scope=local&country=IN"),env),null);
 assert.equal(await run(req("/api/tender?scope=world&country=IN",{headers:{Cookie:"private=1"}}),env),null);
 assert.equal(calls,1);
});

test("registry native cold deadline is 4500ms; failure keeps stale snapshot and safe diagnostic",async()=>{
 const path="/api/real-estate/registry-preview?q=Mumbai";
 const entries=new Map();
 const storage={async match(k){return entries.get(k.url)?.clone()},async put(k,v){entries.set(k.url,v.clone())},async delete(k){return entries.delete(k.url)}};
 const actualCache=load("src/lib/security/public-edge-cache.ts",{}, {Headers,caches:{default:storage}});
 const dep={...deps,"../src/lib/security/public-edge-cache.ts":actualCache};
 const request=req(path);
 await actualCache.storePublicEdgeCache(request,Response.json({items:[{title:"Verified snapshot"}]}),Infinity,true);
 const saved=entries.get(actualCache.publicReadCacheKey(request).key.url);
 saved.headers.set("X-GTH-Fresh-Until",String(Date.now()-1000));
 const controller=new AbortController();let deadline,calls=0;
 const run=load("scripts/cloudflare-native-public-reads.mjs",dep,{Headers,crypto:webcrypto,atob,AbortSignal:{timeout(ms){deadline=ms;return controller.signal}},fetch:async()=>{calls++;controller.abort();throw Error("secret must never appear")}}).nativePublicRead;
 const stale=await run(request,env);
 assert.equal(deadline,4500);assert.equal(calls,1);assert.equal(stale.status,200);
 assert.equal(stale.headers.get("X-GTH-Read-Cache"),"STALE");assert.equal(stale.headers.get("Cache-Control"),"no-store");
 assert.deepEqual(await stale.json(),{items:[{title:"Verified snapshot"}]});
 assert.match(stale.headers.get("X-GTH-Upstream-Diag"),/^op=registry_native_query;outcome=timeout;elapsed_ms=\d+;status=none;id=[a-f0-9-]{36}$/);
 saved.headers.set("X-GTH-Valid-Until",String(Date.now()-1));
 const unavailable=await run(request,env);
 assert.equal(unavailable.status,503);assert.equal(unavailable.headers.get("Cache-Control"),"no-store");
 assert.equal((await unavailable.json()).error,"Registry data service is temporarily unavailable.");
 assert.match(unavailable.headers.get("X-GTH-Upstream-Diag"),/outcome=timeout/);
 assert.equal(entries.size,1);
});
test("registry native malformed JSON/shape and HTTP errors are distinguishable without raw errors",async()=>{
 for(const [fetcher,outcome,status] of [
  [async()=>new Response("{bad",{status:200}),"malformed_response",200],
  [async()=>Response.json({private:"secret"}),"malformed_response",200],
  [async()=>Response.json([null]),"malformed_response",200],
  [async()=>new Response("secret upstream payload",{status:503}),"http_error",503],
  [async()=>{throw Error("secret upstream error")},"network_or_runtime","none"]
 ]){
  const response=await make(fetcher)(req("/api/real-estate/registry-preview?q=Mumbai"),env);
  assert.equal(response.status,503);
  const diag=response.headers.get("X-GTH-Upstream-Diag");
  assert.match(diag,new RegExp("^op=registry_native_query;outcome="+outcome+";elapsed_ms=\\d+;status="+status+";id=[a-f0-9-]{36}$"));
  assert.doesNotMatch(diag,/secret|Mumbai|fixture/);
  assert.deepEqual(await response.json(),{error:"Registry data service is temporarily unavailable."});
 }
});
test("registry native pulse failure preserves verified projects without caching degraded results",async()=>{
 const fetcher=async(input)=>new URL(input).pathname.endsWith("/gth_registry_projects")?Response.json([{id:1,slug:"public-project",title:"Public project",rera_id:"P12345678901"}]):new Response("private",{status:503});
 let stored=0;
 const run=load("scripts/cloudflare-native-public-reads.mjs",{...deps,"../src/lib/security/public-edge-cache.ts":{...deps["../src/lib/security/public-edge-cache.ts"],storePublicEdgeCache:async(_r,v)=>{stored++;return v}}},{fetch:fetcher,atob,Headers,crypto:webcrypto}).nativePublicRead;
 const response=await run(req("/api/real-estate/registry-preview?q=Mumbai"),env);
 assert.equal(response.status,200);assert.equal(stored,0);
 assert.equal((await response.json()).items.length,1);
 assert.match(response.headers.get("X-GTH-Upstream-Diag"),/^op=registry_native_pulse;outcome=http_error;elapsed_ms=\d+;status=503;id=/);
});

test("dual database native mobility routes only catalogue to Travel and keeps traffic on Core",async()=>{
 const isolated={...env,NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED:"true",NEXT_PUBLIC_TRAVEL_SUPABASE_URL:"https://travelfixture.supabase.co",NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY:"sb_publishable_travel_fixture"};
 const calls=[];
 const run=make(async(input,init)=>{
  const u=new URL(input);calls.push([u.hostname,u.pathname,init.headers.apikey]);
  return Response.json(u.pathname.endsWith("/destinations")?[{name:"Mumbai",slug:"mumbai",country:"India",country_code:"IN"}]:{zones:[],reports:[]});
 });
 assert.equal((await run(req("/api/mobility/cities?q=Mumbai"),isolated)).status,200);
 assert.equal((await run(req("/api/mobility/traffic?city=mumbai"),isolated)).status,200);
 assert.deepEqual(calls,[["travelfixture.supabase.co","/rest/v1/destinations","sb_publishable_travel_fixture"],["fixture.supabase.co","/rest/v1/rpc/mobility_traffic_feed",env.NEXT_PUBLIC_SUPABASE_ANON_KEY]]);
 assert.equal(await run(req("/api/mobility/cities?q=Mumbai"),{...isolated,NEXT_PUBLIC_TRAVEL_SUPABASE_ANON_KEY:""}),null);
 assert.equal(calls.length,2,"missing Travel configuration must never query Core");
});

test("native registry exact IDs and district alias match before the limited read",async()=>{
 for(const q of ["pm1234567890123","Raigad"]){
  const native=make(async input=>{
   const url=new URL(input);
   if(url.pathname.endsWith("/gth_registry_projects")){
    if(q==="Raigad")assert.match(url.searchParams.get("or"),/district\.ilike\.Raigad,district\.ilike\.Raigarh/);
    else{
     assert.equal(url.searchParams.get("rera_id"),"eq.PM1234567890123");
     assert.equal(url.searchParams.get("or"),null);
    }
    return Response.json([{id:1,slug:"project-snapshot",title:"Project Snapshot",rera_id:"PM1234567890123",developer:null,builder_name:null}]);
   }
   assert.match(url.pathname,/gth_read_infra_pulse$/);
   return Response.json([]);
  });
  const response=await native(req("/api/real-estate/registry-preview?q="+q),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).items[0]?.rera_id,"PM1234567890123");
 }
});

test("native locality chips put the same geography in the database query as Next",async()=>{
 const search=deps["../src/lib/real-estate/registry-search.ts"];
 for(const q of ["Thane","Dombivli","Palava","Panvel","Navi Mumbai"]){
  const native=make(async input=>{
   const url=new URL(input);
   assert.equal(url.pathname,"/rest/v1/gth_registry_projects");
   assert.equal(url.searchParams.get("or"),"("+search.registryProjectSearch(q).or+")");
   assert.equal(url.searchParams.get("limit"),String(search.REGISTRY_PAGE_SIZE));
   return Response.json([]);
  });
  assert.equal((await native(req("/api/real-estate/registry-preview?q="+encodeURIComponent(q)),env)).status,200);
 }
});
