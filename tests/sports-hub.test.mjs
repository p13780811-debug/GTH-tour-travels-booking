import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {parseQuery,isLeague,validFeed,consensus,normalizeFeed,combine,selectMatches,guardedRefresh,providerCost,canSpend,TTL} from "../src/lib/sports/core.ts";
const file=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("strict allowlist, no duplicate filters or arbitrary provider paths",()=>{
  assert.equal(parseQuery(new URLSearchParams("sport=cricket&filter=live")).sport,"cricket");
  assert.equal(parseQuery(new URLSearchParams("sport=tennis_atp_us_open")).sport,"tennis_atp_us_open");
  for(const q of ["sport=__proto__","sport=tennis_atp","sport=all&sport=cricket","filter=unknown","key=secret","search=%3Cscript%3E","id=../../anything","id=abc"])assert.equal(parseQuery(new URLSearchParams(q)),null);
  assert.equal(isLeague("cricket_ipl"),true);
  assert.equal(validFeed("cricket_ipl","scores"),false);
  assert.equal(validFeed("soccer_epl","scores"),true);
});
const book=(key,outcomes)=>({key,markets:[{key:"h2h",outcomes:outcomes.map(([name,price])=>({name,price}))}]});
test("probability math normalizes per complete bookmaker and preserves draw",()=>{
  const result=consensus([book("a",[["A",2],["B",4],["Draw",4]]),book("b",[["A",1.5],["B",3],["Draw",3]]),book("a",[["A",1.01],["B",100],["Draw",100]]),book("invalid",[["A",2],["B",2]])],"A","B",true);
  assert.equal(result.books,2);
  assert.ok(Math.abs(result.outcomes.reduce((a,v)=>a+v.probability,0)-1)<1e-12);
  assert.ok(Math.abs(result.outcomes[0].probability-.5)<1e-12);
  assert.equal(result.outcomes[0].decimal,1.75);
  assert.equal(consensus([book("bad",[["A",1],["B",2]])],"A","B",false),null);
});
test("live state requires real scores and freshness; cache joins exact identities",()=>{
  const now=Date.parse("2027-01-01T12:00:00Z"),id="a".repeat(32);
  const event={id,sport_key:"soccer_epl",home_team:"A",away_team:"B",commence_time:"2027-01-01T11:00:00Z"};
  const odds=normalizeFeed([{...event,bookmakers:[book("x",[["A",2],["B",3],["Draw",3]])]}],"soccer_epl","odds",now);
  const scores=normalizeFeed([{...event,completed:false,last_update:"2027-01-01T11:59:00Z",scores:[{name:"A",score:"1"},{name:"B",score:"0"}]}],"soccer_epl","scores",now);
  const live=combine([scores,odds],now);
  assert.equal(live[0].status,"live");assert.equal(live[0].insight.books,1);
  assert.equal(selectMatches(live,{sport:"football",filter:"live",search:"A",id:""}).length,1);
  assert.equal(combine([scores,odds],now+TTL.scores*1000+1)[0].status,"unknown");
  assert.equal(combine([scores],now+TTL.stale*1000+1).length,0);
  assert.equal(normalizeFeed([{...event,sport_key:"other"}],"soccer_epl","scores",now).matches.length,0);
});
test("quota fails closed, reserves conservative credits, and never calls provider on missing key or denied claim",async()=>{
  let loads=0,saves=0,trips=0,claims=0;
  const claim=async()=>{claims++;return true;},load=async()=>{loads++;return 7;},save=async()=>{saves++;},trip=async()=>{trips++;};
  assert.equal(await guardedRefresh(false,claim,load,save,trip),"disabled");
  assert.equal(claims,0);
  assert.equal(await guardedRefresh(true,async()=>false,load,save,trip),"blocked");
  assert.equal(await guardedRefresh(true,async()=>{throw Error();},load,save,trip),"blocked");
  assert.equal(loads,0);
  assert.equal(await guardedRefresh(true,claim,load,save,trip),"updated");
  assert.equal(saves,1);
  assert.equal(await guardedRefresh(true,claim,async()=>{throw Error();},save,trip),"unavailable");
  assert.equal(trips,1);assert.equal(saves,1);
  assert.equal(providerCost("scores"),2);assert.equal(providerCost("odds"),1);
  assert.equal(canSpend(26,2),false);assert.equal(canSpend(27,2),true);assert.equal(canSpend(null,1),false);
});
test("server-only provider, protected refresh, cache-only public UI, and reviewed fallback",()=>{
  const provider=file("src/lib/sports/providers/odds.ts"),store=file("src/lib/sports/store.ts"),hub=file("src/lib/sports/hub.ts"),route=file("src/app/api/sports/hub/route.ts"),ui=file("src/components/sports/SportsHub.tsx"),page=file("src/app/sports/page.tsx");
  assert.match(provider,/import "server-only"/);assert.match(provider,/process\.env\.ODDS_API_KEY/);
  for(const s of [ui,page])assert.doesNotMatch(s,/ODDS_API_KEY|CRON_SECRET|api\.the-odds-api\.com|fetch\(/);
  assert.match(store,/import "server-only"/);assert.match(store,/LIMIT_SCRIPT/);
  assert.match(store,/spent\+cost>cap/);assert.match(store,/HINCRBY/);assert.match(store,/refresh-lock/);
  assert.match(route,/timingSafeEqual/);assert.match(route,/confirmFreeTier!==true/);
  assert.doesNotMatch(route.split("export async function GET")[1].split("function owner")[0],/refreshSports|fetch\(/);
  assert.match(hub,/upcomingStadiumEvents/);assert.match(hub,/guardedRefresh\(Boolean\(provider\)/);
  assert.match(ui,/Fixtures from the reviewed event calendar/);
  assert.match(ui,/m\.scores\.length===2/);
  assert.doesNotMatch(ui,/\.insight|\.oddsUpdatedAt|\.oddsStale/);
  assert.match(hub,/eventHotelBookingHref/);assert.match(hub,/destinationFlightHref/);assert.match(hub,/transportMarketplaceHref/);
});

import * as forecasts from "../src/lib/sports/forecast.ts";
import * as core from "../src/lib/sports/core.ts";
import ts from "typescript";
import {runInNewContext} from "node:vm";
import {timingSafeEqual,webcrypto} from "node:crypto";

// Exercise the actual TS route/provider/store in a closed test context.
// All network access is intercepted; never use configured process secrets.
function load(path,imports={},env={},fetchImpl=async()=>{throw Error("Unexpected network access");}){
  const {outputText}=ts.transpileModule(file(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const exports={};
  runInNewContext(outputText,{exports,require:id=>{if(!Object.hasOwn(imports,id))throw Error("Unexpected import "+id);return imports[id];},
    process:{env},fetch:fetchImpl,URL,URLSearchParams,Request,Response,Headers,Buffer,AbortSignal,TextEncoder,TextDecoder,crypto:webcrypto,Date},{filename:path});
  return exports;
}
const prod={VERCEL_ENV:"production",GTH_PUBLIC_LAUNCH_ENABLED:"true",GTH_CLOUDFLARE_INGRESS:"1"};
const auth="fixture-only-owner-secret-not-real";
const post=(body,headers={},suffix="")=>new Request("https://www.gthproglobal.com/api/sports/hub"+suffix,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)});
const authenticated={authorization:"Bearer "+auth};
function routeFixture(env=prod){
  let calls=0;
  const request=load("src/lib/security/request.ts",{"./validators":{}});
  const route=load("src/app/api/sports/hub/route.ts",{"server-only":{},"node:crypto":{timingSafeEqual},"@/lib/security/request":request,"@/lib/sports/core":core,
    "@/lib/sports/hub":{getHub:async()=>({matches:[]}),refreshSports:async()=>{calls++;return "updated";}},
    "@/lib/sports/store":{initializeBudget:async()=>{calls++;return true;},MAX_BUDGET:100,productionSports:()=>env.VERCEL_ENV==="production"&&env.GTH_PUBLIC_LAUNCH_ENABLED==="true"&&env.GTH_CLOUDFLARE_INGRESS==="1"}},{...env,CRON_SECRET:auth});
  return {route,calls:()=>calls};
}
const refresh={action:"refresh",confirmFreeTier:true,sport:"soccer_epl",feed:"odds"};
test("actual owner POST rejects missing/wrong/headerless credentials and untrusted ingress before refresh",async()=>{
  const f=routeFixture();
  for(const request of [post(refresh),post(refresh,{authorization:"Bearer wrong"}),post(refresh,{},"?secret="+auth),post(refresh,{authorization:"Basic "+auth})]){
    assert.equal((await f.route.POST(request)).status,403);
  }
  const untrusted=routeFixture({...prod,GTH_CLOUDFLARE_INGRESS:"0"});
  assert.equal((await untrusted.route.POST(post(refresh,authenticated))).status,403);
  assert.equal(untrusted.calls(),0);
  assert.equal(f.calls(),0);
});
test("actual POST rejects unsafe body fields, cross-origin and query credentials",async()=>{
  const f=routeFixture();
  for(const body of [{...refresh,competition:"soccer_epl"},{...refresh,sport:"../../x"},{...refresh,feed:"scores",sport:"cricket_ipl"},{...refresh,feed:"scores",sport:"tennis_atp_wimbledon"},{...refresh,confirmFreeTier:"true"},{action:"initialize",confirmFreeTier:true,credits:101},{action:"initialize",confirmFreeTier:true,credits:1.5},[]]){
    assert.equal((await f.route.POST(post(body,authenticated))).status,400);
  }
  assert.equal((await f.route.POST(post(refresh,{...authenticated,origin:"https://example.invalid"}))).status,400);
  assert.equal((await f.route.POST(post(refresh,authenticated,"?refresh=true"))).status,400);
  assert.equal((await f.route.GET(new Request("https://www.gthproglobal.com/api/sports/hub?competition=x"))).status,400);
  assert.equal(f.calls(),0);
  assert.equal((await f.route.POST(post(refresh,authenticated))).status,200);
  assert.equal(f.calls(),1);
});
test("actual provider refuses unsupported endpoints and insufficient reserve without a fetch",async()=>{
  let calls=0;
  const p=load("src/lib/sports/providers/odds.ts",{"server-only":{},"../core":core},{ODDS_API_KEY:"fixture-not-real"},async()=>{calls++;throw Error("private URL and header fixture");}).oddsProvider();
  for(const league of ["cricket_ipl","cricket_odi","tennis_atp_wimbledon","tennis_wta_aus_open_singles","unknown"]){
    await assert.rejects(p.load(league,"scores",100),/Provider budget unavailable/);
  }
  await assert.rejects(p.load("soccer_epl","odds",25),/Provider budget unavailable/);
  await assert.rejects(p.load("soccer_epl","scores",26),/Provider budget unavailable/);
  assert.equal(calls,0);
  await assert.rejects(p.metadata(),e=>e.message==="Provider unavailable"&&!e.cause);
  assert.equal(calls,1); // intercepted exception; no actual network call
  assert.equal(load("src/lib/sports/providers/odds.ts",{"server-only":{},"../core":core}).oddsProvider(),null);
});
test("Redis reservation contract provisions circuit in same EVAL and finishes only matching claim",async()=>{
  const commands=[];
  const limiter=file("src/lib/security/rate-limit.ts").match(/export const LIMIT_SCRIPT = `([\s\S]*?)`;/)[1];
  const s=load("src/lib/sports/store.ts",{"server-only":{},"@/lib/security/rate-limit":{LIMIT_SCRIPT:limiter},"./core":core},{...prod,UPSTASH_REDIS_REST_URL:"https://fixture.upstash.io/",UPSTASH_REDIS_REST_TOKEN:"fixture-only-token"},async(_url,init)=>{
    const cmd=JSON.parse(init.body);commands.push(cmd);
    return Response.json({result:cmd[1]===limiter?[1,0]:1});
  });
  const token="11111111-1111-4111-8111-111111111111";
  assert.equal(await s.initializeBudget(101),false);
  assert.equal(await s.claimRefresh("cricket_ipl","scores",token),false);
  assert.equal(commands.length,0);
  assert.equal(await s.initializeBudget(100),true);
  assert.match(commands[0][1],/cap>100/);
  assert.equal(await s.claimRefresh("soccer_epl","scores",token),true);
  assert.deepEqual(commands[1].slice(2),[2,"{gth:sports:v1}:operator:minute","{gth:sports:v1}:operator:day",2,60,12,86400]);
  const claim=commands[2];
  assert.match(claim[1],/spent\+cost>cap/);
  assert.match(claim[1],/redis\.call\('HINCRBY',KEYS\[1\],'spent',cost\)/);
  assert.match(claim[1],/redis\.call\('SET',KEYS\[4\],ARGV\[3\],'EX',86400\)/);
  assert.deepEqual(claim.slice(2),[4,"{gth:sports:v1}:budget","{gth:sports:v1}:refresh-lock","{gth:sports:v1}:cooldown:soccer_epl:scores","{gth:sports:v1}:circuit",2,600,token]);
  await s.finishCircuit(token,false);await s.finishCircuit(token,true);
  assert.match(commands[3][1],/redis\.call\('GET',KEYS\[1\]\)~=ARGV\[1\]/);
  assert.match(commands[3][1],/redis\.call\('EXPIRE',KEYS\[1\],86400\)/);
  assert.deepEqual(commands[3].slice(2),[1,"{gth:sports:v1}:circuit",token,"failure"]);
  assert.deepEqual(commands[4].slice(2),[1,"{gth:sports:v1}:circuit",token,"success"]);
});
test("unknown provider venue uses general discovery and reviewed fallback contains no fake odds/scores",async()=>{
  const now=new Date("2026-12-16T12:00:00Z");
  const snapshot=core.normalizeFeed([{id:"a".repeat(32),sport_key:"soccer_epl",home_team:"London Team",away_team:"Other Team",commence_time:"2026-12-17T12:00:00Z"}],"soccer_epl","odds",now.getTime());
  const stadiums=load("src/lib/travel/stadiums.ts");
  let stored=[snapshot];
  const fail=()=>{throw Error("Unverified destination must not use destination-specific routing");};
  const h=load("src/lib/sports/hub.ts",{"./forecast":forecasts,"server-only":{},"@/lib/travel/stadiums":stadiums,
    "@/lib/travel/hotel-routing":{eventHotelBookingHref:fail},"@/lib/destinations/ecosystem":{destinationFlightHref:fail},
    "@/lib/travel/transport-marketplace-context":{transportMarketplaceHref:fail},"@/lib/travel/stadium-ticket-destinations":{ticketDestinations:[]},"./core":core,
    "./providers/odds":{oddsProvider:()=>null},"./store":{readSportsStore:async()=>({snapshots:stored,metadata:null}),productionSports:()=>false}});
  const result=await h.getHub({...core.DEFAULT_QUERY,sport:"football"},now);
  assert.equal(result.matches.length,1);
  const m=result.matches[0];
  assert.equal(m.links.city,null);assert.equal(m.links.stadium,null);assert.equal(m.links.hotels,"/hotels");assert.equal(m.links.flights,"/flights");assert.equal(m.links.transport,"/transport");
  assert.equal(m.insight,null);assert.equal(m.scores.length,0);
  stored=[];
  // Reviewed fixtures can have verified destination links: use the real catalogue,
  // but replace only the routing helper side effects in this closed test context.
  const fallback=load("src/lib/sports/hub.ts",{"./forecast":forecasts,"server-only":{},"@/lib/travel/stadiums":stadiums,
    "@/lib/travel/hotel-routing":{eventHotelBookingHref:()=>"/hotels"},"@/lib/destinations/ecosystem":{destinationFlightHref:()=>"/flights"},
    "@/lib/travel/transport-marketplace-context":{transportMarketplaceHref:()=>"/transport"},"@/lib/travel/stadium-ticket-destinations":{ticketDestinations:[]},"./core":core,
    "./providers/odds":{oddsProvider:()=>null},"./store":{readSportsStore:async()=>({snapshots:[],metadata:null}),productionSports:()=>false}});
  const data=await fallback.getHub(core.DEFAULT_QUERY,now);
  assert.equal(data.state,"reviewed");assert.ok(data.matches.length>0);
  assert.ok(data.matches.every(m=>m.source==="reviewed"&&m.insight===null&&m.scores.length===0&&m.links.stadium));
});
test("server component and client-facing source do not import private adapters or log secrets",()=>{
  const ui=file("src/components/sports/SportsHub.tsx"),page=file("src/app/sports/page.tsx");
  for(const s of [ui,page]){
    assert.match(s,/import "server-only"/);
    assert.doesNotMatch(s,/providers\/odds|sports\/store|ODDS_API_KEY|UPSTASH_REDIS_REST_TOKEN|CRON_SECRET|["']use client["']/);
  }
  assert.match(ui,/bg-\[var\(--text\)\] text-\[var\(--bg\)\]/);
  assert.match(ui,/grid-cols-1 gap-2 min-\[400px\]:grid-cols-2/);
  assert.doesNotMatch(ui,/tracking-widest text-\[var\(--gold\)\]/);
  const ops=file("src/lib/sports/OPERATIONS.md");
  assert.match(ops,/unauthorized POST 403/);
  assert.match(ops,/--header @-/);
  assert.match(ops,/Never activate the independent PR #228/);
  for(const path of ["src/lib/sports/providers/odds.ts","src/lib/sports/store.ts","src/app/api/sports/hub/route.ts"])assert.doesNotMatch(file(path),/console\.(?:log|error|warn|debug)|throw error/);
});

test("marketplace sport and fixture slug validation is strict; pagination stays outside API",()=>{
  for(const sport of ["cricket","football","tennis"])assert.equal(core.isSport(sport),true);
  for(const sport of ["all","Cricket","__proto__","../tennis"])assert.equal(core.isSport(sport),false);
  const slug="match-soccer_epl-"+"a".repeat(32);
  assert.equal(core.validPredictionSlug(slug),true);
  assert.equal(core.validPredictionSlug("reviewed-melbourne-cricket-ground-2026-12-26"),true);
  for(const s of ["match-invalid-"+"a".repeat(32),"../match","reviewed-x","match-soccer_epl-foo"])assert.equal(core.validPredictionSlug(s),false);
  assert.equal(core.parseMarketplaceQuery({page:"2"},"tennis").page,2);
  assert.equal(core.parseMarketplaceQuery({sport:"soccer_epl"},"tennis").invalid,true);
  assert.equal(core.parseMarketplaceQuery({page:"0"}).invalid,true);
  assert.equal(core.parseMarketplaceQuery({sport:["cricket","football"]}).invalid,true);
  assert.equal(core.parseQuery(new URLSearchParams("page=2")),null);
});
test("exact prediction lookup covers uncapped catalogue, stable reviewed canonical and 404 candidates",async()=>{
  const now=new Date("2026-12-16T12:00:00Z");
  const id="b".repeat(32);
  const snapshot=core.normalizeFeed([{id,sport_key:"cricket_test_match",home_team:"Australia",away_team:"New Zealand",commence_time:"2026-12-26T00:00:00Z"}],"cricket_test_match","odds",now.getTime());
  const stadiums=load("src/lib/travel/stadiums.ts");
  const h=load("src/lib/sports/hub.ts",{"./forecast":forecasts,"server-only":{},"@/lib/travel/stadiums":stadiums,
    "@/lib/travel/hotel-routing":{eventHotelBookingHref:()=>"/hotels"},"@/lib/destinations/ecosystem":{destinationFlightHref:()=>"/flights"},
    "@/lib/travel/transport-marketplace-context":{transportMarketplaceHref:()=>"/transport"},"@/lib/travel/stadium-ticket-destinations":{ticketDestinations:[]},"./core":core,
    "./providers/odds":{oddsProvider:()=>{throw Error("Provider access forbidden");}},"./store":{readSportsStore:async()=>({snapshots:[snapshot],metadata:null}),productionSports:()=>false}});
  const canonical="reviewed-melbourne-cricket-ground-2026-12-26";
  const detail=await h.getMatchDetail(canonical,now);
  assert.equal(detail.match.predictionSlug,canonical);
  assert.equal(detail.match.links.city,"Melbourne");
  assert.equal((await h.getMatchDetail("match-cricket_test_match-"+id,now)).match.predictionSlug,canonical);
  assert.equal(await h.getMatchDetail("match-soccer_epl-"+"f".repeat(32),now),null);
  assert.equal(await h.getMatchDetail("../secret",now),null);
  const list=await h.getHub(core.DEFAULT_QUERY,now);
  for(const m of list.matches)assert.ok(await h.getMatchDetail(m.predictionSlug,now));
});
test("collection and fixture metadata/JSON-LD use canonical origin and do not invent event offers or venues",()=>{
  const stadiums=load("src/lib/travel/stadiums.ts");
  const destinations=load("src/lib/travel/stadium-ticket-destinations.ts");
  const site=load("src/lib/seo/site.ts");
  const seo=load("src/lib/sports/marketplace.ts",{"server-only":{},"@/lib/seo/site":site,"@/lib/travel/stadiums":stadiums,"@/lib/travel/stadium-ticket-destinations":destinations,"@/lib/travel/stadium-concierge":{venueLocations:{}},"@/lib/destinations/visual-media":{LUXURY_VISUALS:{tickets:"/images/luxury/tickets.webp"}},"./core":core});
  const titles=new Set();
  for(const mode of ["sports","cricket","football","tennis","predictions"]){
    const m=seo.collectionMetadata(mode);titles.add(m.title);
    assert.match(m.alternates.canonical,/^https:\/\/www\.gthproglobal\.com\//);
    assert.equal(m.robots.index,false);
    assert.equal(m.openGraph.url,m.alternates.canonical);
    assert.equal(m.twitter.card,"summary_large_image");
    const graph=seo.collectionSchema(mode)["@graph"];
    if(mode==="tennis") assert.equal(graph[0].relatedLink,undefined);
    if(mode==="cricket") {
      assert.ok(graph[0].relatedLink.some(link=>link.endsWith("/stadiums/wankhede-stadium")));
      assert.ok(!graph[0].relatedLink.some(link=>link.endsWith("/stadiums/wembley-stadium")));
    }
    assert.equal(graph[0]["@type"],"CollectionPage");assert.equal(graph[1]["@type"],"BreadcrumbList");
  }
  assert.equal(titles.size,5);assert.equal(seo.directories().venues.length,11);
  assert.equal(seo.directories("tennis").venues.length,0);
  const match={title:"A vs B",label:"Premier League",start:"2027-01-01T10:00:00Z",predictionSlug:"match-soccer_epl-"+"a".repeat(32),source:"provider",venueSlug:null,sourceUrl:null,links:{city:null,tickets:"/tickets/sports"}};
  const event=seo.matchSchema(match)["@graph"][0];
  assert.equal(event["@type"],"SportsEvent");assert.equal(event.location,undefined);assert.equal(event.offers,undefined);
  const m=seo.matchMetadata(match);assert.ok(m.alternates.canonical.endsWith(match.predictionSlug));
  assert.ok(!seo.jsonLd({name:"</script>"}).includes("</script>"));
  const reviewed={...match,label:"Concerts",source:"reviewed",venueSlug:"singapore-national-stadium",sourceUrl:"https://example.invalid/event"};
  const known=seo.matchSchema(reviewed)["@graph"][0];assert.equal(known["@type"],"Event");assert.equal(known.location.name,"Singapore National Stadium");
});
test("new pages enforce server-only rendering, dynamic metadata, exact notFound and no provider imports",()=>{
  for(const p of ["src/app/sports/page.tsx","src/app/sports/[sport]/page.tsx","src/app/predictions/page.tsx","src/app/predictions/[slug]/page.tsx"]){
    const s=file(p);assert.match(s,/import "server-only"/);assert.match(s,/generateMetadata/);assert.doesNotMatch(s,/ODDS_API_KEY|CRON_SECRET|UPSTASH_REDIS_REST_TOKEN|providers\/odds|sports\/store|fetch\(/);
    if(p.includes("["))assert.match(s,/notFound\(\)/);
  }
  assert.match(file("src/app/sports/[sport]/page.tsx"),/generateStaticParams/);
  const ui=file("src/components/sports/SportsHub.tsx");
  assert.match(ui,/application\/ld\+json/);assert.match(ui,/\/predictions\/"\+m\.predictionSlug/);
  assert.doesNotMatch(ui,/text-white|bg-black|text-yellow-500|style=\{/);
});

test("reviewed forecasts work across all sports with empty provider cache",async()=>{
  const now=new Date("2026-12-26T12:00:00Z");
  const h=load("src/lib/sports/hub.ts",{"./forecast":forecasts,"server-only":{},"@/lib/travel/stadiums":load("src/lib/travel/stadiums.ts"),
    "@/lib/travel/hotel-routing":{eventHotelBookingHref:()=>"/hotels"},"@/lib/destinations/ecosystem":{destinationFlightHref:()=>"/flights"},
    "@/lib/travel/transport-marketplace-context":{transportMarketplaceHref:()=>"/transport"},"@/lib/travel/stadium-ticket-destinations":{ticketDestinations:[]},"./core":core,
    "./providers/odds":{oddsProvider:()=>{throw Error("No refresh allowed");}},"./store":{readSportsStore:async()=>({snapshots:[],metadata:null}),productionSports:()=>false}});
  for(const sport of core.SPORTS){
    const list=await h.getHub({...core.DEFAULT_QUERY,sport},now);
    const cards=list.matches.filter(m=>m.forecast);
    assert.ok(cards.length>=2);
    for(const m of cards){
      const detail=await h.getMatchDetail(m.predictionSlug,now);
      assert.deepEqual(detail.match.forecast,m.forecast);
      assert.equal(m.insight,null);
    }
  }
});
