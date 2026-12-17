import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { load } from "./helpers/load-local-media.mjs";
import { publicLandingRequest } from "../scripts/cloudflare-landing-attribution.mjs";
import { htmlCacheEntry } from "../scripts/cloudflare-public-html-cache.mjs";

const registry = load("src/lib/partners/spotlight.ts");
const start = new Date("2026-12-05T18:00:00Z");
test("all seven scheduled campaigns are present and ranked for each vertical", () => {
  const first = {home:["nuitee"],hotels:["nuitee","trip"],train:["12go"],bus:["12go"],transfers:["12go"],
    tours:["klook","getyourguide"],activities:["klook","getyourguide"]};
  for (const [placement, expected] of Object.entries(first)) {
    const cards = Array.from(registry.orderedCampaigns(placement));
    assert.equal(new Set(cards.map(c => c.id)).size, 7);
    assert.deepEqual(cards.slice(0,expected.length).map(c => c.id),expected);
    for (const c of cards) {
      assert.equal(registry.campaignActive(c, +start), true);
      assert.ok(statSync("public/partners/marks/"+c.id+".webp").size > 180);
      assert.equal(c.mobileRatio,"5/4"); assert.equal(c.desktopRatio,"3/2");
    }
  }
  const window={startsAt:"2026-12-05T00:00:00Z",endsAt:"2026-12-06T00:00:00Z"};
  assert.equal(registry.campaignActive(window,Date.parse(window.startsAt)-1),false);
  assert.equal(registry.campaignActive(window,Date.parse(window.startsAt)),true);
  assert.equal(registry.campaignActive(window,Date.parse(window.endsAt)),false);
});

test("referral destinations preserve each established supplier's identity and tracking contract", () => {
  const href = (id, placement="home") => new URL(registry.promotionDestination(id,placement,start),"https://www.gthproglobal.com");
  const klook=href("klook","tours"), gyg=href("getyourguide","activities"), trip=href("trip","hotels");
  assert.equal(klook.hostname,"tp.media");assert.equal(klook.searchParams.get("marker"),"417668");
  assert.equal(klook.searchParams.get("sub_id"),"gth_spotlight_tours");
  assert.equal(new URL(klook.searchParams.get("u")).searchParams.get("query"),"Paris activities");
  assert.equal(gyg.searchParams.get("partner_id"),"DF3NBKA");assert.equal(gyg.searchParams.get("cmp"),"gth_spotlight_activities");
  assert.equal(trip.pathname,"/hotels/tokyo-hotels-list-228/");assert.ok(trip.searchParams.get("Allianceid"));
  assert.ok(trip.searchParams.get("SID"));assert.equal(trip.searchParams.get("trip_sub1"),"gth_spotlight_hotels");
  assert.deepEqual([href("travelpayouts").protocol,href("travelpayouts").host,href("travelpayouts").pathname],["https:","radicalstorage.tpo.lv","/iDuI1UD0"]);
  assert.equal(href("impact").pathname,"/affiliate-disclosure"); assert.equal(href("nuitee").searchParams.get("city"),"London");
  for (const [placement,mode] of [["train","train"],["bus","bus"],["transfers","transfer"]]) {
    const u=href("12go",placement);assert.equal(u.pathname,"/go/transport/reserve");assert.equal(u.searchParams.get("mode"),mode);
    assert.equal(u.searchParams.get("from"),"Mumbai");assert.equal(u.searchParams.get("to"),"Pune");
    assert.ok(Date.parse(u.searchParams.get("date"))>start.valueOf());
  }
});

test("only reviewed campaign-tagged anonymous HTML shares a regional key", () => {
  const origin="https://www.gthproglobal.com", env={GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"production",GTH_PUBLIC_LAUNCH_ENABLED:"true"};
  for (const path of ["/","/hotels","/real-estate","/tours","/activities","/tender"]) {
    const clean=new Request(origin+path);
    const tagged=new Request(clean.url+"?utm_campaign=city%20break&utm_medium=email");
    const normalized=publicLandingRequest(tagged,env,"abc");
    assert.equal(normalized.url,clean.url);
    assert.equal(htmlCacheEntry(normalized,env,"abc").key.url,htmlCacheEntry(clean,env,"abc").key.url);
  }
  for(const [path,init] of [["/account?utm_source=feed"],["/api/hotels/discovery?utm_medium=email"],["/hotels?city=Tokyo&utm_source=feed"],
    ["/hotels?utm_medium=a&utm_medium=b"],["/tours?utm_source=a",{headers:{cookie:"session=private"}}],
    ["/?utm_source=a",{headers:{authorization:"Bearer fixture"}}],["/?utm_source=a",{headers:{rsc:"1"}}],
    ["/?utm_source=a",{headers:{"cache-control":"no-cache"}}],["/?utm_source=a",{method:"POST"}]]) {
    const req=new Request(origin+path,init);assert.strictEqual(publicLandingRequest(req,env,"abc"),req);
  }
});

test("New York exact and alternate records retain country, duplicates fail closed, reviewed editorial guides survive catalogue outages", async()=>{
 const {resolveDestinationRowBatched}=load("src/lib/destinations/country.ts");
 const {reviewedDestinationGuide}=load("src/lib/destinations/editorial-guide.ts");
 const alternate={slug:"new-york-city-us",name:"New York City",country:"United States",country_code:"US"};
 const read=async rows=>resolveDestinationRowBatched("new-york","United States",async(candidates,country)=>{
   assert.deepEqual(Array.from(candidates),["new-york","new-york-us","new-york-city","new-york-city-us"]);assert.equal(country,alternate.country);return rows;
 });
 assert.equal((await read([alternate])).row,alternate);
 const current={...alternate,slug:"new-york-city"};
 assert.equal((await read([current])).row,current);
 assert.equal((await read([current,current])).status,"ambiguous");
 assert.equal((await read([{...current,country_code:"GB"}])).status,"missing");
 await assert.rejects(read([{...current,country:"Canada"}]));
 assert.equal((await read([alternate,alternate])).status,"ambiguous");
 assert.equal((await read([{...alternate,country_code:"GB"}])).status,"missing");
 assert.equal(reviewedDestinationGuide("new-york","United States").country,"United States");
 assert.equal(reviewedDestinationGuide("new-york","Canada"),null);
 assert.equal(reviewedDestinationGuide("unpublished","United States"),null);
});


test("the non-runtime provenance ledger retains exact origins and content hashes for local brand marks", () => {
 const provenance=JSON.parse(readFileSync("src/lib/partners/brand-marks.json"));
 assert.equal(new Set(provenance.map(item=>item.id)).size,7);
 for(const item of provenance){
  const content=readFileSync("public/partners/marks/"+item.id+".webp");
  assert.equal(createHash("sha256").update(content).digest("hex"),item.sha256);
  for(const ref of [item.sourcePage,item.asset]){
   if(ref.selector){assert.equal(ref.selector,"header");continue;}
   assert.match(ref.origin,/^[a-z0-9.-]+$/);
   assert.equal(typeof ref.relativePath,"string");
   assert.ok(!ref.relativePath.startsWith("/")&&!ref.relativePath.includes(".."));
  }
 }
});


test("customer-facing partner displays exclude internal attribution networks without changing referral destinations", () => {
 for(const placement of registry.placements){
  const cards=Array.from(registry.customerCampaigns(placement));
  assert.equal(cards.length,5);
  assert.ok(cards.every(c=>c.badge==="Booking partner"||c.badge==="Official partner"));
  assert.ok(!cards.some(c=>c.id==="impact"||c.id==="travelpayouts"));
  assert.equal(registry.orderedCampaigns(placement).length,7);
 }
 const component=readFileSync("src/components/partners/PartnerSpotlight.tsx","utf8");
 const controls=readFileSync("src/components/partners/PromotionControls.tsx","utf8");
 const css=readFileSync("src/components/partners/spotlight.module.css","utf8");
 const home=component.slice(component.indexOf('if (placement === "home")'),component.indexOf("const cards = resolveBanners"));
 assert.match(home,/Our Partners/);
 assert.doesNotMatch(home,/data-offer-rail|Affiliate disclosure|data-promotion-link|<a\b/);
 assert.doesNotMatch(component,/data-brand-strip|styles\.cornerMark|styles\.centerMark|\{c\.badge\}/);
 assert.doesNotMatch(controls,/data-brand-strip|Pause brand strip/);
 assert.doesNotMatch(css,/@keyframes brands|mask-image/);
 assert.match(readFileSync("src/components/partners/ContextualPromoBannerStrip.tsx","utf8"),/rel="sponsored noopener noreferrer"/);
});

test("mapped pages show only reviewed complementary categories with distinct local photos",()=>{
 const {resolveBanners}=load("src/lib/partners/resolve-banners.ts");
 for(const placement of ["flights","hotels","transport","train","bus","cars","transfers","ferry","tours","activities","destinations","featured","travel"]){
  const cards=Array.from(resolveBanners(placement,undefined,+start));
  const ids=cards.map(c=>c.campaign.id);
  assert.ok(ids.includes("nuitee")&&ids.includes("aviasales")&&ids.includes("trip-flight"));
  if(["flights","activities","tours","destinations"].includes(placement)){
   assert.ok(ids.includes("pickup")&&!ids.includes("klook"));
  }else assert.ok(ids.includes("klook")&&ids.includes("getyourguide"));
  assert.equal(new Set(cards.map(c=>c.photo.url)).size,cards.length);
  for(const {campaign,photo,active,href} of cards){
   assert.equal(active,true);
   assert.ok(statSync("public"+photo.url).size>0);
   assert.equal(href,"/go/promotions/"+campaign.id+"?placement="+placement);
   assert.ok(registry.safeBannerTarget(campaign.id,registry.promotionDestination(campaign.id,placement,start)));
  }
 }
 for(const key of ["home","admin","tender","real-estate","checkout","auth","app","__proto__","flights&next=x"])
  assert.equal(resolveBanners(key).length,0);
});

test("promotion targets reject spoofed providers, credentials, nested redirects and invalid schedules",()=>{
 const valid=new URL(registry.promotionDestination("trip-flight","flights",start));
 const spoof=new URL(valid);spoof.hostname+=".invalid";
 const auth=new URL(valid);auth.username="x";
 const nested=new URL(registry.promotionDestination("pickup","flights",start));
 nested.searchParams.set("u",spoof.href);
 for(const bad of ["//"+valid.host+valid.pathname,spoof.href,auth.href,"javascript:alert(1)",valid.href+"\n","/go/marketplace-evil?x",nested.href])
  for(const id of ["trip-flight","pickup","aviasales"])assert.equal(registry.safeBannerTarget(id,bad),false);
 const flight=new URL(registry.promotionDestination("trip-flight","flights",start));
 assert.ok(flight.searchParams.get("SID"));
 assert.equal(flight.searchParams.get("trip_sub1"),"gth_spotlight_flights");
 assert.equal(registry.campaignActive({startsAt:"invalid",endsAt:null},+start),false);
 assert.equal(registry.campaignActive({startsAt:start.toISOString(),endsAt:start.toISOString()},+start),false);
});

test("directory banners leave featured city photos and the flight search action unique",()=>{
 const {resolveBanners}=load("src/lib/partners/resolve-banners.ts");
 const {createMediaResolverSession}=load("src/lib/media/mediaFactory.ts");
 const {resolveLocationPhoto}=load("src/lib/media/locationMedia.ts");
 const session=createMediaResolverSession();
 const primary=new Set();
 for(const [city,country] of [["London","GB"],["Kolkata","IN"],["Singapore","SG"],["Tokyo","JP"],["New York","US"]]){
  const photo=resolveLocationPhoto(session,city,{city,country});
  assert.ok(photo);
  primary.add(photo.identity);
 }
 const cards=resolveBanners("destinations",undefined,+start);
 assert.equal(cards.length,5);
 for(const card of cards)assert.ok(!primary.has(card.photo.identity));
 for(const {campaign} of resolveBanners("travel",undefined,+start))assert.notEqual(campaign.cta,"Search flights");
});
