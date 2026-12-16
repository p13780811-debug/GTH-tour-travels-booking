import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {selectSightCards,experienceRegion} from "../src/lib/travel/destination-visual-policy.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
for(const [city,country,code] of [["Bangkok","Thailand","TH"],["Kolkata","India","IN"],["Nuremberg","Germany","DE"]]){
 test(city+" rejects wrong city, broken and repeated photos",()=>{
  const row={id:"1",title:"Fixture sight",city,country,image:"fixture-a",category:"Sightseeing"};
  const result=selectSightCards([row,{...row,id:"2",title:"Duplicate"},{...row,id:"3",image:"broken"},{...row,id:"4",image:"fixture-b",city:"Other"}],city,country,new Set(["fixture-a","fixture-b"]));
  assert.deepEqual(result,[row]);assert.equal(experienceRegion(code),code==="DE"?"global":"asia");
 });
}
test("visual partner routes use existing attribution and no retired partner",()=>{
 const config=read("src/lib/travel/partner-banners.ts");
 assert.doesNotMatch(config,/ekta/i);
 assert.match(config,/visualPartnerHref/);
 const route=read("src/app/api/travel/visual-partner/route.ts");
 assert.match(route,/const target=visualPartnerSearch/);
 assert.match(read("src/components/flights/FlightArrivalMarketplace.tsx"),/<FlightAirportHotels[^>]+\/>/);
});

import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const partners=load("src/lib/travel/partner-search.ts");
const cruise=load("src/lib/travel/cruise-provider-search.ts",{"@/lib/travel/partner-search":partners});
const search=load("src/lib/travel/visual-partner-search.ts",{
 "@/lib/travel/partner-search":partners,"@/lib/travel/cruise-provider-search":cruise
});
const factory=load("src/lib/router/deepLinkFactory.ts");
const {GET}=load("src/app/api/travel/visual-partner/route.ts",{
 "next/server":{NextResponse:(await import("next/server.js")).NextResponse},"@/lib/router/deepLinkFactory":factory,
 "@/lib/travel/visual-partner-search":search
});
const request=params=>GET(new Request("https://example.org/?city=Bangkok&country=Thailand&"+params));
test("both offers and named sights retain exact destination and publisher tracking",()=>{
 for(const title of ["","Grand Palace"]){
  const query=[title,"Bangkok Thailand"].filter(Boolean).join(" ");
  const target=provider=>{
   const r=request("provider="+provider+(title?"&title="+encodeURIComponent(title):""));
   assert.equal(r.status,302);
   return new URL(r.headers.get("location"));
  };
  const k=target("klook");
  assert.equal(k.protocol,"https:");assert.equal(k.host,"tp.media");assert.equal(k.pathname,"/r");
  for(const [key,value] of Object.entries({campaign_id:"137",marker:"417668",p:"4110",trs:"504342",sub_id:"gth_visual_sights"}))assert.equal(k.searchParams.get(key),value);
  const inner=new URL(k.searchParams.get("u"));
  assert.equal(inner.protocol,"https:");assert.equal(inner.host,"www.klook.com");
  assert.equal(inner.pathname,"/en-IN/search/result/");assert.equal(inner.searchParams.get("query"),query);
  const g=target("guide");
  assert.equal(g.protocol,"https:");assert.equal(g.host,"www.getyourguide.com");assert.equal(g.pathname,"/s/");
  assert.equal(g.searchParams.get("q"),query);assert.equal(g.searchParams.get("partner_id"),"DF3NBKA");
  assert.equal(g.searchParams.get("cmp"),"gth_visual_sights");assert.equal(g.searchParams.get("utm_medium"),"online_publisher");
 }
 for(const params of ["provider=other","provider=guide&provider=klook","provider=klook&url=external","provider=guide&city=Paris"])assert.equal(request(params).status,400);
});

test("any arrival city scopes supplier photos and both tracked offers to the same country",async()=>{
 const policy=await import("../src/lib/travel/destination-visual-policy.mjs");
 const banners=load("src/lib/travel/partner-banners.ts",{
  "@/lib/router/deepLinkFactory":factory,"./destination-visual-policy.mjs":policy
 });
 const media=load("src/lib/tours/supplier-products.ts",{"../router/deepLinkFactory":factory});
 const sampled=[];
 const {prepareSights}=load("src/components/travel/DestinationVisualModules.tsx",{
  "@/lib/media/image-header":load("src/lib/media/image-header.ts",{},{Uint8Array}),"react/jsx-runtime":{},"server-only":{},"next/cache":{unstable_cache:fn=>fn},
  "@/lib/router/deepLinkFactory":factory,"@/lib/tours/supplier-catalog":{},
  "@/lib/tours/supplier-products":media,
  "@/lib/tours/destination-supplier-identity":load("src/lib/tours/destination-supplier-identity.ts"),
  "@/lib/travel/destination-visual-policy.mjs":policy,
  "@/lib/travel/partner-banners":banners,"./DestinationSightCarousel":{}
 },{crypto,Uint8Array,fetch:async image=>{
  sampled.push(image);
  return new Response(image.endsWith("5.jpg")?"invalid":readFileSync("public/images/cities/kolkata.jpg"),{status:image.endsWith("2.jpg")?404:200,headers:{"content-type":"image/jpeg"}});
 }});
 for(const [name,code,country] of [["Lisbon","PT","Portugal"],["Kolkata","IN","India"],["Bangkok","TH","Thailand"]]){
  const row=(id,region)=>({id,name:"Museum "+id,city:{name,country:region},image:media.WEGOTRIP_API.split("/api/")[0]+"/media/"+id+".jpg"});
  const cards=await prepareSights(name,code,{rows:[row(1,country),row(2,country),row(3,"Elsewhere"),row(4,country),row(5,country)],products:[]});
  assert.equal(cards.length,1);assert.equal(cards[0].title,"Museum 1");
  const offers=banners.destinationBanners(name,country,code);
  assert.equal(offers.length,2);
  const providers=new Set();
  for(const item of [...offers,...cards]){
   const params=new URLSearchParams(item.href.split("?")[1]);
   assert.equal(params.get("city"),name);assert.equal(params.get("country"),country);
   if(item===cards[0])assert.equal(params.get("title"),"Museum 1");
   else providers.add(params.get("provider"));
  }
  assert.equal(providers.size,2);
 }
 assert.equal(sampled.length,12);
 assert.ok(sampled.every(url=>!url.endsWith("3.jpg")));
});

// Existing licensed local files, exact arrival identity and stable unique allocation.
import {load as loadLocalMedia} from "./helpers/load-local-media.mjs";
import {existsSync} from "node:fs";
test("Kolkata arrival uses two distinct local landmarks and an honest tour photograph",()=>{
 const {createMediaResolverSession}=loadLocalMedia("src/lib/media/mediaFactory.ts");
 const {withDestinationPhotoOriginals}=loadLocalMedia("src/lib/media/destinationPhotoPool.ts");
 const {selectArrivalPhotos}=loadLocalMedia("src/lib/flights/arrival-photos.ts");
 const session=withDestinationPhotoOriginals(createMediaResolverSession());
 const airport={city:"Kolkata",countryCode:"IN",code:"CCU"};
 const result=selectArrivalPhotos(session,airport);
 const urls=[...result.offers,result.tour].map(item=>item?.url);
 assert.equal(urls[0],"/images/locations/kolkata--1.webp");
 assert.equal(urls[1],"/images/locations/eden-gardens--1.webp");
 assert.equal(urls[2],"/images/transport/tour-01.webp");
 assert.equal(result.tour.representative,true);
 assert.equal(new Set(urls).size,3);for(const url of urls)assert.ok(existsSync("public"+url),url);
 assert.deepEqual([...selectArrivalPhotos(session,airport).offers].map(item=>item?.url),urls.slice(0,2));
 const foreign=selectArrivalPhotos(withDestinationPhotoOriginals(createMediaResolverSession()),{...airport,countryCode:"GB"});
 assert.ok(foreign.offers.every(item=>item===null));assert.equal(foreign.tour?.representative,true);
 assert.match(read("src/components/flights/FlightArrivalMarketplace.tsx"),/banners\?\.tours/);
 assert.match(read("src/components/flights/FlightMedia.tsx"),/Tour category photograph/);
});
