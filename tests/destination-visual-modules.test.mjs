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
