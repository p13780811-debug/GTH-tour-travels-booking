import test from "node:test";
import assert from "node:assert/strict";
import {resolveLinkPreferences,contextualHotelHref,contextualTourHref,transportDeepLink,officialReraHref,readSavedLinkPreferences,selectedPreferenceCookies,nuiteeLinkLocale,resolveTransportRedirect} from "../src/lib/router/deepLinkFactory.ts";
const now=new Date("2026-12-01T12:00:00Z");
test("visitor currency takes precedence over destination; explicit and saved win",()=>{
 assert.equal(resolveLinkPreferences({visitorCountry:"IN",destinationCountry:"GB"}).currency,"INR");
 assert.equal(resolveLinkPreferences({selected:{currency:"EUR"},saved:{currency:"USD"},visitorCountry:"IN"}).currency,"EUR");
 assert.equal(resolveLinkPreferences({saved:{currency:"GBP"},visitorCountry:"IN"}).currency,"GBP");
 assert.equal(resolveLinkPreferences({visitorCountry:"IN",supportedCurrencies:["USD"]}).currency,"USD");
});
test("unmapped hotel and tour intent is encoded, defaults visible, malformed input rejected",()=>{
 const href=contextualHotelHref({city:"L’Île-Rousse",country:"FR",currency:"INR"},now);
 const u=new URL(href,"https://gthproglobal.com");
 assert.equal(u.searchParams.get("city"),"L’Île-Rousse");assert.equal(u.searchParams.get("currency"),"INR");
 assert.equal(u.searchParams.get("checkin"),"2026-12-08");assert.equal(u.searchParams.get("checkout"),"2026-12-10");
 assert.equal(contextualHotelHref({city:"https://evil.test"},now),null);
 assert.equal(contextualHotelHref({city:"London",checkin:"2026-12-10"},now),null);
 const tour=new URL(contextualTourHref({city:"Goa",title:"Boat tour",productId:123,date:"2026-12-05",people:3,currency:"GBP",locale:"en"},now),"https://gthproglobal.com");
 assert.equal(tour.pathname,"/tours/123");assert.equal(tour.searchParams.get("productId"),"123");assert.equal(tour.searchParams.get("date"),"2026-12-05");assert.equal(tour.searchParams.get("people"),"3");assert.equal(tour.searchParams.get("currency"),"GBP");assert.equal(tour.searchParams.get("locale"),"en");
 assert.equal(new URL(contextualTourHref({city:"Goa",productId:"p123"},now),"https://gthproglobal.com").pathname,"/tours");
});
test("transport routes retain date and people without inventing currency parameters",()=>{
 const p=new URLSearchParams({mode:"train",from:"Mumbai",to:"Pune",date:"2026-12-05",people:"2",currency:"INR"});
 const link=transportDeepLink(p,now);assert.equal(link.context,"partial");const u=new URL(link.fallback);
 assert.equal(u.origin,"https://12go.asia");assert.equal(u.pathname,"/en/train/mumbai/pune");assert.equal(u.searchParams.get("date"),"2026-12-05");assert.equal(u.searchParams.get("people"),"2");assert.ok(u.searchParams.get("z"));assert.equal(u.searchParams.has("currency"),false);
 p.append("to","Delhi");assert.equal(transportDeepLink(p,now),null);
 assert.equal(officialReraHref("https://maharera.maharashtra.gov.in.evil.test/"),null);
});

test("saved preferences are strictly parsed, explicit selections persist without visitor metadata",()=>{
 const saved=readSavedLinkPreferences("session=opaque; gth-travel-currency=GBP; gth-travel-locale=fr");
 assert.equal(resolveLinkPreferences({saved,visitorCountry:"IN",destinationCountry:"GB"}).currency,"GBP");
 assert.equal(resolveLinkPreferences({saved,visitorCountry:"IN",destinationCountry:"GB"}).locale,"fr");
 assert.equal(resolveLinkPreferences({selected:{currency:"INR",locale:"en"},saved,visitorCountry:"GB"}).currency,"INR");
 assert.equal(readSavedLinkPreferences("gth-travel-currency=GBP; gth-travel-currency=USD").currency,null);
 assert.equal(readSavedLinkPreferences("gth-travel-locale=%0d%0a").locale,null);
 assert.equal(selectedPreferenceCookies({currency:"GBP",locale:"fr"}).length,2);
 assert.ok(selectedPreferenceCookies({currency:"GBP"})[0].includes("Secure; HttpOnly; SameSite=Lax"));
 assert.deepEqual(selectedPreferenceCookies({currency:"BAD",locale:"<script>"}),[]);
 assert.equal(nuiteeLinkLocale("fr"),"fr");assert.equal(nuiteeLinkLocale("hi"),"en");
});

test("shared framework/native transport resolution retains supported context and stops preference loss",async()=>{
 const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 const p=new URLSearchParams({mode:"train",from:"Mumbai",to:"Pune",date,people:"3"});
 const url="https://gthproglobal.com/go/12go?"+p;
 const link=transportDeepLink(p);
 assert.equal(await resolveTransportRedirect(url,async(target,init)=>{assert.equal(target,link.target);assert.equal(init.redirect,"manual");return new Response(null,{status:200});}),link.target);
 assert.equal(await resolveTransportRedirect(url,async()=>new Response(null,{status:302,headers:{Location:"/"}})),link.fallback);
 assert.equal(await resolveTransportRedirect(url,async()=>new Response(null,{status:503})),link.fallback);
 p.set("currency","INR");p.set("locale","en");
 const local=new URL(await resolveTransportRedirect("https://gthproglobal.com/go/12go?"+p,async()=>{assert.fail("Unsupported currency must not launch supplier probe");}));
 assert.equal(local.pathname,"/transport");assert.equal(local.searchParams.get("currency"),"INR");assert.equal(local.searchParams.get("locale"),"en");assert.equal(local.searchParams.get("date"),date);
});

test("closed discovery and exact product contracts reject generic or injected products",async()=>{
 const {approvedDiscoveryHref,reviewedExperienceProductHref,wegoTripCatalogueHref,aviasalesResultHref}=await import("../src/lib/router/deepLinkFactory.ts");
 assert.equal(approvedDiscoveryHref("https://tpo.lv/GFuzmgYk"),"https://tpo.lv/GFuzmgYk");
 assert.throws(()=>approvedDiscoveryHref("https://www.trip.com/hotels/"));
 assert.equal(reviewedExperienceProductHref("https://www.klook.com/"),null);
 assert.equal(reviewedExperienceProductHref("https://www.getyourguide.com/london-l57/a-t12/?next=https://evil.test"),null);
 assert.equal(reviewedExperienceProductHref("https://www.klook.com/en-IN/activity/185166-goa-lexicon-dinner-cruise/"),"https://www.klook.com/en-IN/activity/185166-goa-lexicon-dinner-cruise/");
 assert.equal(wegoTripCatalogueHref("london",123,{slug:"walk",id:456}),"https://wegotrip.com/london-d123/walk-p456/");
 assert.equal(wegoTripCatalogueHref("london",123,{slug:"bad/slug",id:456}),null);
 assert.equal(aviasalesResultHref("BOM","LHR","2026-12-11",3),"https://www.aviasales.com/search/BOM1112LHR3");
 assert.equal(aviasalesResultHref("BOM","LHR","2026-02-30",3),null);
});
