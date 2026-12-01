// Isolated Chromium landing evidence. No login, checkout, or artificial tracked clicks.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {tripFlightSearchHref,tripDestinationHotelHref} from "../src/lib/travel/trip-direct-affiliate.ts";
import {worldwideFlightHandoff} from "../src/lib/travel/worldwide-flight-handoff.ts";
import {transportDeepLink} from "../src/lib/router/deepLinkFactory.ts";
const browser=await chromium.launch({headless:true});
const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
const clean=s=>s.normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();
function formats(iso){
 const d=new Date(iso+"T12:00:00Z"),day=d.getUTCDate(),month=d.getUTCMonth()+1,year=d.getUTCFullYear();
 const names=["short","long"].map(m=>new Intl.DateTimeFormat("en-GB",{month:m,timeZone:"UTC"}).format(d));
 return [iso,day+"/"+month+"/"+year,String(day).padStart(2,"0")+"/"+String(month).padStart(2,"0")+"/"+year,...names.flatMap(m=>[day+" "+m,m+" "+day,String(day).padStart(2,"0")+" "+m,m+" "+String(day).padStart(2,"0")])].map(clean);
}
const hasDate=(value,iso)=>formats(iso).some(f=>new RegExp("(^|[^\\p{L}\\p{N}])"+f.replace(/[.*+?^$()|[\]\\]/g,"\\$&")+"($|[^\\p{L}\\p{N}])","u").test(clean(value)));
async function controls(page){
 const result=[];
 for(const frame of page.frames()){
  const list=await frame.locator('input,select,button,[role="button"],[role="combobox"],.date-description,[data-testid*="date" i],[data-testid*="guest" i],[aria-label*="check-in" i],[aria-label*="check-out" i],[class*="checkin" i],[class*="checkout" i],[class*="date-description" i],[class*="date-range" i],[class*="datepicker" i],[class*="guest-summary" i],[class*="passenger-summary" i],[class*="search-summary" i]').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=="hidden"&&!n.closest('[role="grid"],[role="dialog"],[role="listbox"]')).map(n=>({label:[n.getAttribute("aria-label"),n.getAttribute("placeholder"),n.getAttribute("name"),n.getAttribute("data-testid"),n.getAttribute("class")].filter(Boolean).join(" ").slice(0,150),value:[n.value,n.innerText,n.getAttribute("aria-valuetext")].filter(Boolean).join(" ").trim().slice(0,180)})).filter(n=>n.value));
  result.push(...list);
 }
 return result;
}
async function requireControls(page,check,stage){
 let rows=[];
 for(let i=0;i<15;i++){
  rows=await controls(page);
  if(check(rows))return;
  await page.waitForTimeout(800);
 }
 // Evidence is deliberately restricted to fixture dates and selected-control
 // presence; do not emit page text, URLs, cookies or customer data.
 console.log("CONTROL_EVIDENCE",stage,JSON.stringify({controls:rows.length,dateControls:rows.filter(r=>/date|check.?in|check.?out|depart/i.test(r.label)).length,guestControls:rows.filter(r=>/guest|adult|room|passenger|travell?er/i.test(r.label+" "+r.value)).length}));
 assert.fail("Rendered selected control not verified: "+stage);
}
async function landing(context,url,allowedHost){
 const page=await context.newPage(),r=await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});
 assert.ok(r?.ok());assert.ok(allowedHost(new URL(page.url()).hostname));
 return page;
}
let failed=0;
async function run(name,fn){
 const context=await browser.newContext({locale:"en-GB",viewport:{width:390,height:844}});
 let stage="initial";try{await fn(context,s=>{stage=s});console.log("VERIFIED",name);}catch{failed++;console.log("UNVERIFIED_OR_FAILED",name,stage);}finally{await context.close();}
}
try{
 for(const item of [{city:"London",country:"GB",currency:"INR"},{city:"Mumbai",country:"IN",currency:"GBP"}]){
  await run("Nuitee "+item.city+" "+item.currency,async(context,stage)=>{
   const start=date(7),end=date(9);
   const p=new URLSearchParams({mode:"hotels",city:item.city,country:item.country,start,end,people:"3",currency:item.currency,locale:"en",surface:"app"});
   stage("gth-redirect");const response=await context.request.get("http://127.0.0.1:3000/go/marketplace?"+p,{maxRedirects:0,timeout:30000});assert.equal(response.status(),303);
   stage("handoff-contract");const target=new URL(response.headers().location);
   assert.equal(target.origin,"https://hotel.gthproglobal.com");assert.equal(target.pathname,"/hotels");
   assert.equal(target.searchParams.get("currency"),item.currency);assert.equal(target.searchParams.get("checkin"),start);assert.equal(target.searchParams.get("checkout"),end);assert.equal(target.searchParams.get("language"),"en");
   assert.equal(JSON.parse(Buffer.from(target.searchParams.get("occupancies"),"base64").toString("utf8"))[0].adults,3);
   stage("supplier-navigation");const page=await landing(context,target,h=>h===target.hostname);
   stage("visible-destination");await page.getByText(new RegExp("\\b"+item.city+"\\b","i")).first().waitFor({state:"visible",timeout:30000});
   stage("visible-currency");await page.getByText(new RegExp(item.currency==="INR"?"INR|₹":"GBP|£","i")).first().waitFor({state:"visible",timeout:20000});
   stage("visible-dates");
   try{await requireControls(page,rows=>rows.some(r=>hasDate(r.value,start))&&rows.some(r=>hasDate(r.value,end)),"dates");}
   catch(error){
    // Inspect actual rendered text nodes, retaining only short fixture-matching
    // values and element semantics. Never log page HTML, query strings or cookies.
    const evidence=await page.locator("body *").evaluateAll((nodes,dates)=>nodes.filter(n=>n.childElementCount<=2&&n.getClientRects().length&&getComputedStyle(n).visibility!=="hidden").map(n=>({tag:n.tagName,role:n.getAttribute("role"),className:String(n.className).slice(0,100),text:(n.innerText||"").trim()})).filter(n=>n.text.length>0&&n.text.length<=80&&dates.some(d=>n.text.toLowerCase().includes(d.toLowerCase()))).slice(0,30),[...formats(start),...formats(end)]);
    console.log("RENDERED_DATE_CANDIDATES",JSON.stringify(evidence));
    throw error;
   }
   stage("visible-occupancy");await requireControls(page,rows=>rows.some(r=>/\b3\s*(?:adults?|guests?|travell?ers?)\b/i.test(r.value)||/adult|guest/i.test(r.label)&&r.value==="3"),"occupancy");
   stage("visible-language");assert.match(await page.locator("html").getAttribute("lang")??"",/^en(?:-|$)/i);
  });
 }
 // Public supplier landings without live referral IDs: the actual builder
 // contract is asserted first. This avoids manufacturing affiliate clicks.
 const departure=date(10),trip=tripFlightSearchHref("BOM","LHR",departure,"3");
 await run("Trip.com flights",async(context,stage)=>{
  stage("handoff-contract");assert.ok(trip);const u=new URL(trip);assert.equal(u.searchParams.get("dcity"),"bom");assert.equal(u.searchParams.get("acity"),"lhr");assert.equal(u.searchParams.get("ddate"),departure);assert.equal(u.searchParams.get("quantity"),"3");
  for(const key of ["Allianceid","SID","trip_sub1","trip_sub3"])u.searchParams.delete(key);
  stage("supplier-navigation");const page=await landing(context,u,h=>h==="trip.com"||h.endsWith(".trip.com"));
  stage("visible-route");await requireControls(page,rows=>rows.some(r=>/Mumbai|BOM/i.test(r.value))&&rows.some(r=>/London|LHR/i.test(r.value)),"route");
  stage("visible-date");await requireControls(page,rows=>rows.some(r=>hasDate(r.value,departure)),"date");
  stage("visible-passengers");await requireControls(page,rows=>rows.some(r=>/\b3\s*(adult|passenger|travell?er)/i.test(r.value)),"passengers");
 });
 await run("Trip.com hotels (city-only contract)",async(context,stage)=>{
  stage("handoff-contract");const link=tripDestinationHotelHref("london","GB");assert.ok(link);const u=new URL(link);for(const key of ["Allianceid","SID","trip_sub1","trip_sub3"])u.searchParams.delete(key);
  stage("supplier-navigation");const page=await landing(context,u,h=>h==="trip.com"||h.endsWith(".trip.com"));
  stage("visible-city");await page.getByText(/\bLondon\b/i).first().waitFor({state:"visible",timeout:20000});
  // City landing is explicitly not full stay prefill. Keep release blocked.
  stage("unsupported-stay-prefill");assert.fail("No verified stay parameters for this contract");
 });
 await run("Aviasales flights",async(context,stage)=>{
  stage("handoff-contract");const link=worldwideFlightHandoff("BOM","LHR",departure,"3","123");assert.ok(link);const u=new URL(link);assert.equal(u.searchParams.get("marker"),"123");u.searchParams.delete("marker");
  stage("supplier-navigation");const page=await landing(context,u,h=>h==="aviasales.com"||h.endsWith(".aviasales.com"));
  stage("visible-route");await requireControls(page,rows=>rows.some(r=>/Mumbai|BOM/i.test(r.value))&&rows.some(r=>/London|LHR/i.test(r.value)),"route");
  stage("visible-date");await requireControls(page,rows=>rows.some(r=>hasDate(r.value,departure)),"date");
  stage("visible-passengers");await requireControls(page,rows=>rows.some(r=>/\b3\s*(adult|passenger|travell?er)/i.test(r.value)),"passengers");
 });
 await run("12Go train",async(context,stage)=>{
  const p=new URLSearchParams({mode:"train",from:"Mumbai",to:"Pune",date:departure,people:"3"});
  stage("framework-contract");const link=transportDeepLink(p);assert.ok(link);const res=await context.request.get("http://127.0.0.1:3000/go/12go?"+p,{maxRedirects:0,timeout:30000});assert.equal(res.status(),307);assert.ok([link.target,link.fallback].includes(res.headers().location));
  const u=new URL(link.fallback);u.searchParams.delete("z");
  stage("supplier-navigation");const page=await landing(context,u,h=>h==="12go.asia"||h.endsWith(".12go.asia"));
  stage("visible-route");await requireControls(page,rows=>rows.some(r=>/Mumbai/i.test(r.value))&&rows.some(r=>/Pune/i.test(r.value)),"route");
  stage("visible-date");await requireControls(page,rows=>rows.some(r=>hasDate(r.value,departure)),"date");
  stage("visible-passengers");await requireControls(page,rows=>rows.some(r=>/\b3\s*(adult|passenger|travell?er)/i.test(r.value)),"passengers");
 });
}finally{await browser.close();}
if(failed)process.exitCode=1;
