import test from "node:test";
import assert from "node:assert/strict";
import {resolveLinkPreferences,contextualHotelHref,contextualTourHref,transportDeepLink,officialReraHref} from "../src/lib/router/deepLinkFactory.ts";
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
 assert.equal(new URL(contextualTourHref({city:"Goa",title:"Boat tour",productId:"p123"},now),"https://gthproglobal.com").searchParams.get("productId"),"p123");
});
test("transport routes retain date and people without inventing currency parameters",()=>{
 const p=new URLSearchParams({mode:"train",from:"Mumbai",to:"Pune",date:"2026-12-05",people:"2",currency:"INR"});
 const link=transportDeepLink(p,now);assert.equal(link.context,"partial");const u=new URL(link.fallback);
 assert.equal(u.origin,"https://12go.asia");assert.equal(u.pathname,"/en/train/mumbai/pune");assert.equal(u.searchParams.get("date"),"2026-12-05");assert.equal(u.searchParams.get("people"),"2");assert.ok(u.searchParams.get("z"));assert.equal(u.searchParams.has("currency"),false);
 p.append("to","Delhi");assert.equal(transportDeepLink(p,now),null);
 assert.equal(officialReraHref("https://maharera.maharashtra.gov.in.evil.test/"),null);
});
