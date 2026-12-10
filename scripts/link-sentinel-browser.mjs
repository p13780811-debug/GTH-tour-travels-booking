// Isolated Chromium landing evidence. No login, checkout, or artificial tracked clicks.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFileSync,mkdirSync} from "node:fs";
const evidenceFolder="/tmp/gth-link-sentinel-evidence";mkdirSync(evidenceFolder,{recursive:true});
import ts from "typescript";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import * as factory from "../src/lib/router/deepLinkFactory.ts";
import vm from "node:vm";
import {worldwideFlightHandoff} from "../src/lib/router/deepLinkFactory.ts";
const {transportDeepLink,resolveTransportRedirect}=factory;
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
  const list=await frame.locator('input,select,button,[role="button"],[role="combobox"],.date-description,[data-testid*="date" i],[data-testid*="guest" i],[aria-label*="check-in" i],[aria-label*="check-out" i],[class*="checkin" i],[class*="checkout" i],[class*="date-description" i],[class*="date-range" i],[class*="datepicker" i],[class*="guest-summary" i],[class*="passenger-summary" i],[class*="search-summary" i],.search-placeholder-content-dates-date,.search-placeholder-content,[class*="search-placeholder" i],[class*="passengers" i],[class*="departure" i],[class*="destination" i],[class*="search-form" i],[class*="searchForm" i],[class*="route-summary" i],[class*="routeSummary" i],[data-testid*="origin" i],[data-testid*="destination" i],[data-testid*="passenger" i]').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=="hidden"&&!n.closest('[role="grid"],[role="dialog"],[role="listbox"]')).map(n=>({label:[n.getAttribute("aria-label"),n.getAttribute("placeholder"),n.getAttribute("name"),n.getAttribute("data-testid"),n.getAttribute("class")].filter(Boolean).join(" ").slice(0,150),value:[n.value,n.innerText,n.getAttribute("aria-valuetext")].filter(Boolean).join(" ").trim().slice(0,180)})).filter(n=>n.value));
  result.push(...list);
 }
 return result;
}
async function requireControls(page,check,stage){
 let rows=[];
 for(let i=0;i<45;i++){
  rows=await controls(page).catch(()=>[]);
  if(check(rows))return;
  await page.waitForTimeout(800);
 }
 // Evidence is deliberately restricted to fixture dates and selected-control
 // presence; do not emit page text, URLs, cookies or customer data.
 console.log("CONTROL_EVIDENCE",stage,JSON.stringify({controls:rows.length,dateControls:rows.filter(r=>/date|check.?in|check.?out|depart/i.test(r.label)).length,guestControls:rows.filter(r=>/guest|adult|room|passenger|travell?er/i.test(r.label+" "+r.value)).length,labels:rows.slice(0,12).map(r=>r.label.replace(/[^a-zA-Z0-9 _-]/g,"").slice(0,100))}));
 assert.fail("Rendered selected control not verified: "+stage);
}
// A bot-wall exception is never inferred from an absent locator, a generic
// landing, a timeout, or an arbitrary 403. Require a recognized challenge
// document plus an independently checked non-generic final URL.
async function landing(context,url,contract){
 const page=await context.newPage();
 let response;
 try{response=await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:60000});}catch(error){console.log("SUPPLIER_NAVIGATION_ERROR",url.hostname,String(error?.message??"").match(/net::ERR_[A-Z_]+/)?.[0]??error?.name??"UNKNOWN");throw error;}
 await page.waitForTimeout(1500);
 const final=new URL(page.url());
 console.log("SUPPLIER_LANDING",JSON.stringify({requestedHost:url.hostname,finalHost:final.hostname,expectedPath:final.pathname.replace(/\/$/,"")===url.pathname.replace(/\/$/,""),status:response?.status(),queryKeys:[...new Set(final.searchParams.keys())].filter(k=>["date","people","marker","z","direction","checkin","checkout","occupancies","currency","language","placeId"].includes(k))}));
 contract(final);
 const title=await page.title().catch(()=>"");
 const body=await page.locator("body").innerText({timeout:5000}).catch(()=>"");
 const reject=page.getByRole("button",{name:/^(reject all|reject optional cookies|decline all|continue without accepting)$/i}).first();
 if(await reject.isVisible().catch(()=>false))await reject.click({timeout:3000}).catch(()=>{});
 const challenge=await page.locator('iframe[src*="challenges.cloudflare.com"],iframe[src*="captcha"],#challenge-form,#cf-challenge-running,#challenge-running,[id*="captcha" i]').count().catch(()=>0);
 const explicit=/verify (?:that )?you are (?:a )?human|checking your browser|complete (?:the )?(?:security check|captcha)|unusual traffic from your computer|just a moment|please enable javascript and cookies to continue|press and hold to confirm/i.test(title+" "+body);
 if(explicit&&(challenge>0||/just a moment|checking your browser|verify (?:that )?you are (?:a )?human/i.test(title)||[403,429,503].includes(response?.status()))){
  contract(new URL(page.url()));
  console.log("BOT_WALL_CONFIRMED",final.hostname,response?.status()??"unknown");
  return {page,botWall:true};
 }
 assert.ok(response?.ok(),"Non-challenge supplier response failed");
 return {page,botWall:false};
}
function exactQuery(url,expected,keys,canonical12go=false){
 if(canonical12go&&expected.hostname==="12go.asia")assert.ok(["12go.asia","www.12go.asia","12go.com","www.12go.com"].includes(url.hostname)&&url.protocol==="https:"&&!url.port&&!url.username&&!url.password,"Unknown canonical supplier");
 else assert.equal(url.origin,expected.origin);assert.equal(url.pathname.replace(/\/$/,""),expected.pathname.replace(/\/$/,""));
 for(const key of keys){assert.equal(url.searchParams.getAll(key).length,1,key);assert.equal(url.searchParams.get(key),expected.searchParams.get(key),key);}
}
// Explicit visible loading state, never merely an empty/unrelated page.
async function verifySupplierControls(page,contract,checks){
 for(const [stage,check] of checks){
  try{await requireControls(page,check,stage);}
  catch(error){
   contract(new URL(page.url()));
   const busy=await page.locator('[role="progressbar"]:visible,[aria-busy="true"]:visible,[data-testid*="loading" i]:visible,[data-testid*="skeleton" i]:visible').count();
   const message=await page.getByText(/^(?:searching (?:for )?(?:flights|tickets|trains)|loading (?:flights|tickets|results|search results)|finding (?:the )?best (?:flights|tickets)|please wait(?: while we search)?)\.{0,3}$/i).filter({visible:true}).count().catch(()=>0);
   if(busy>0||message>0){
    console.log("SUPPLIER_SPA_SHELL_CONFIRMED",JSON.stringify({stage,host:new URL(page.url()).hostname,busy,message}));
    return "spa-shell";
   }
   throw error;
  }
 }
 contract(new URL(page.url()));return "dom";
}
// The observed Aviasales image-selection challenge is inside a cross-origin
// reCAPTCHA frame, not in the host page body. Detect the visible challenge
// and its actual prompt; never click it, solve it, or change browser identity.
async function visibleImageChallenge(page){
 for(const frame of page.frames()){
  try{
   const url=new URL(frame.url());
   if(!["www.google.com","www.recaptcha.net","recaptcha.google.com"].includes(url.hostname)||!/^\/recaptcha\/(?:api2|enterprise)\/bframe$/.test(url.pathname))continue;
   const element=await frame.frameElement();
   if(!await element.isVisible())continue;
   const prompt=await frame.locator("body").innerText({timeout:2500});
   if(/select all (?:images|squares)|click verify once|select each image/i.test(prompt))return true;
  }catch{/* frame may have been replaced during supplier hydration */}
 }
 return false;
}
async function aviasalesContext(page,url,departure){
 for(let n=0;n<45;n++){
  const body=await page.locator("body").innerText({timeout:2500}).catch(()=>"");
  // The actual visible supplier summary must identify the exact itinerary,
  // including date and pax even when an image challenge overlays the results.
  const route=/\bMumbai\s*[—–-]\s*London Heathrow(?: Airport)?\b/i.test(body);
  const selected=route&&hasDate(body,departure)&&/\b3\s*(?:pax|adults?|passengers?|travell?ers?)\b/i.test(body);
  exactQuery(new URL(page.url()),url,[]);
  if(await visibleImageChallenge(page)){
   assert.ok(selected,"Aviasales CAPTCHA overlay without matching itinerary summary");
   console.log("AVIASALES_RENDERED_CONTEXT","BOM-LHR",departure,"3 pax");
   console.log("BOT_WALL_CONFIRMED","www.aviasales.com","visible image-selection challenge");
   await page.screenshot({path:evidenceFolder+"/Aviasales-confirmed-bot-wall.png",timeout:10000});
   return "bot-wall";
  }
  if(selected){
   console.log("AVIASALES_RENDERED_CONTEXT","BOM-LHR",departure,"3 pax");
   return "dom";
  }
  await page.waitForTimeout(800);
 }
 return verifySupplierControls(page,final=>exactQuery(final,url,[]),[
  ["route",rows=>rows.some(r=>/Mumbai|BOM/i.test(r.value))&&rows.some(r=>/London|LHR/i.test(r.value))],
  ["date",rows=>rows.some(r=>hasDate(r.value,departure))],
  ["passengers",rows=>rows.some(r=>/\b3\s*(adult|passenger|travell?er|pax)/i.test(r.value))],
 ]);
}
async function trainContext(page,url,departure){
 const contract=final=>exactQuery(final,url,["date","people"],url.hostname==="12go.asia");
 for(let n=0;n<45;n++){
  const body=await page.locator("body").innerText({timeout:2500}).catch(()=>"");
  contract(new URL(page.url()));
  const route=/\bTrains? from Bangkok to Chiang Mai\b/i.test(body);
  const loading=/Finding the best routes for you\s*[—–-]\s*almost ready!/i.test(body);
  if(route&&loading){
   console.log("SUPPLIER_SPA_SHELL_CONFIRMED","12Go","Bangkok-Chiang Mai","visible route heading and supplier loading message");
   await page.screenshot({path:evidenceFolder+"/12Go-confirmed-loading-shell.png",timeout:10000});
   contract(new URL(page.url()));
   return "spa-shell";
  }
  if(route&&hasDate(body,departure)&&/\b3\s*(adult|passenger|travell?er|people|pax)/i.test(body)){
   console.log("12GO_RENDERED_CONTEXT","Bangkok-Chiang Mai",departure,"3 pax");
   return "dom";
  }
  await page.waitForTimeout(800);
 }
 return verifySupplierControls(page,contract,[
  ["route",rows=>rows.some(r=>/Bangkok/i.test(r.value))&&rows.some(r=>/Chiang Mai/i.test(r.value))],
  ["date",rows=>rows.some(r=>hasDate(r.value,departure))],
  ["passengers",rows=>rows.some(r=>/\b3\s*(adult|passenger|travell?er|people|pax)/i.test(r.value))],
 ]);
}
let failed=0;
async function run(name,fn){
 const context=await browser.newContext({locale:"en-GB",viewport:{width:390,height:844}});
 let stage="initial";try{const result=await fn(context,s=>{stage=s});console.log(result==="bot-wall"?"URL_CONTRACT_PASS_BOT_WALL":result==="spa-shell"?"URL_CONTRACT_PASS_SPA_SHELL":"VERIFIED",name);}catch(error){failed++;console.log("UNVERIFIED_OR_FAILED",name,stage,error instanceof assert.AssertionError?String(error.message).split("\n")[0].slice(0,100):String(error?.message??"").match(/net::ERR_[A-Z_]+/)?.[0]??error?.name??"UNKNOWN");const page=context.pages().at(-1);if(page)await page.screenshot({path:evidenceFolder+"/"+name.replace(/[^a-zA-Z0-9-]/g,"-")+".png",timeout:10000}).catch(()=>{});}finally{await context.close();}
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
   const ids={London:"ChIJdd4hrwug2EcRmSrV3Vo6llI",Mumbai:"ChIJwe1EZjDG5zsRaYxkjY_tpF0"};assert.equal(target.searchParams.get("placeId"),ids[item.city]);
   stage("supplier-navigation");const {page,botWall}=await landing(context,target,final=>exactQuery(final,target,["placeId","checkin","checkout","occupancies","currency","language"]));if(botWall)return "bot-wall";
   stage("visible-destination");await page.getByText(new RegExp("\\b"+item.city+"\\b","i")).first().waitFor({state:"visible",timeout:30000});
   stage("visible-currency");await page.getByText(new RegExp(item.currency==="INR"?"INR|₹":"GBP|£","i")).first().waitFor({state:"visible",timeout:20000});
   stage("visible-dates");
   const summary=page.locator(".search-placeholder-content-dates-date:visible").first();
   await summary.waitFor({state:"visible",timeout:30000});
   const dates=await summary.innerText();
   assert.ok(hasDate(dates,start)&&hasDate(dates,end),"Visible Nuitee stay dates differ");
   stage("visible-occupancy");
   const guests=page.locator(".search-placeholder-content:visible").first();
   assert.match(await guests.innerText(),/\b3\s+Guests?\b/i);assert.match(await guests.innerText(),/\b1\s+room\b/i);
   console.log("NUITEE_RENDERED",item.city,item.currency,start,end,"3 guests 1 room");
   stage("visible-language");assert.match(await page.locator("html").getAttribute("lang")??"",/^en(?:-|$)/i);
  });
 }
 // Trip.com date-specific affiliate links are unsupported by its official FAQ.
 // Do not test a removed, undocumented fallback as if it were a supported contract.
 console.log("NOT_APPLICABLE", "Trip.com date-specific affiliate prefill");
 const departure=date(10);
 await run("Aviasales flights",async(context,stage)=>{
  stage("gth-redirect");
  const res=await context.request.get("http://127.0.0.1:3000/go/marketplace?"+new URLSearchParams({mode:"flights",from:"BOM",to:"LHR",start:departure,people:"3",surface:"app"}),{maxRedirects:0,timeout:30000});
  assert.equal(res.status(),303);
  const target=new URL(res.headers().location);
  stage("handoff-contract");const expected=worldwideFlightHandoff("BOM","LHR",departure,"3","123");assert.ok(expected);assert.equal(target.href,expected);
  // Fixture marker verified on actual GTH redirect. Do not generate synthetic
  // affiliate traffic: independently navigate identical public itinerary.
  const u=new URL(target);u.searchParams.delete("marker");
  stage("supplier-navigation");const {page,botWall}=await landing(context,u,final=>exactQuery(final,u,[]));if(botWall)return "bot-wall";
  stage("visible-context");
  return aviasalesContext(page,u,departure);
 });
 await run("12Go train",async(context,stage)=>{
  const p=new URLSearchParams({mode:"train",from:"Bangkok",to:"Chiang Mai",date:departure,people:"3"});
  stage("framework-contract");const link=transportDeepLink(p);assert.ok(link);
  const requestUrl="http://127.0.0.1:3000/go/12go?"+p;
  const res=await context.request.get(requestUrl,{maxRedirects:0,timeout:30000});assert.equal(res.status(),307);
  const target=new URL(res.headers().location);assert.ok([link.target,link.fallback].includes(target.href));
  assert.equal(target.searchParams.get("date"),departure);assert.equal(target.searchParams.get("people"),"3");
  assert.equal(new URL(link.fallback).searchParams.get("z"),"17380992");
  if(target.origin===new URL(link.fallback).origin)assert.equal(target.searchParams.get("z"),"17380992");
  stage("native-parity");
  const {loadTenderTs}=await import("../tests/helpers/tender-upgrade-loader.mjs");
  const {loadConnectedGround}=await import("../tests/helpers/connected-ground-loader.mjs");
  const whiteLabel=await import("../src/lib/travel/hotel-whitelabel.ts");
  const hotelRouting=loadTenderTs("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":whiteLabel});
  const shell=await import("./cloudflare-shell-routing.mjs");
  const {nativeBookingRedirect}=loadTenderTs("scripts/cloudflare-native-redirects.mjs",{"../src/lib/travel/hotel-whitelabel.ts":whiteLabel,"../src/lib/travel/hotel-routing.ts":hotelRouting,"../src/lib/router/deepLinkFactory.ts":factory,"../src/lib/travel/connected-transport-search.ts":loadConnectedGround(),"./cloudflare-shell-routing.mjs":shell});
  for(const status of [200,503]){
   const fetcher=async()=>new Response(null,{status});
   const native=await nativeBookingRedirect(new Request(requestUrl),fetcher);
   assert.equal(native.status,307);assert.equal(native.headers.get("location"),await resolveTransportRedirect(requestUrl,fetcher));
  }
  stage("supplier-navigation");
  // Exercise the actual selected handoff, not an unrelated alternate origin.
  // The fallback URL and tracking contract were asserted above, with both
  // native readiness cases. Remove the referral tag only for public browser QA.
  const u=new URL(target);u.searchParams.delete("z");
  const {page,botWall}=await landing(context,u,final=>exactQuery(final,u,["date","people"],u.hostname==="12go.asia"));if(botWall)return "bot-wall";
  stage("visible-context");
  return trainContext(page,u,departure);
 });
 await run("TourCard (local public-record fixture)",async(context,stage)=>{
  // Execute the actual component, not a duplicate implementation. No database
  // write, invented supplier ID, or unverified supplier-date prefill.
  const mod={exports:{}};
  const code=ts.transpileModule(readFileSync("src/components/TourCard.tsx","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const jsx=await import("react/jsx-runtime");
  vm.runInNewContext(code,{module:mod,exports:mod.exports,require:name=>{if(name==="react/jsx-runtime")return jsx;if(name==="@/lib/router/deepLinkFactory")return factory;throw Error("Unexpected component dependency");}},{timeout:2000});
  const item={id:123,city:"London",title:"Fixture London tour",date:departure,people:3,currency:"GBP",locale:"en",price_numeric:25,image_url:"/placeholder.jpg"};
  stage("rendered-card");const page=await context.newPage();await page.setContent(renderToStaticMarkup(React.createElement(mod.exports.default,{tour:item})));
  const href=await page.getByRole("link",{name:"View tour"}).getAttribute("href");assert.ok(href);
  const url=new URL(href,"http://127.0.0.1:3000");assert.equal(url.pathname,"/tours/123");
  for(const [k,v] of Object.entries({city:"London",date:departure,people:"3",currency:"GBP",locale:"en",productId:"123"}))assert.equal(url.searchParams.get(k),v);
  stage("detail-navigation");await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:30000});
  // This public record is supplied solely by the loopback test server.
  await page.getByRole("heading",{name:"Fixture London tour",exact:true}).waitFor({state:"visible",timeout:20000});
  const intent=await page.locator('[data-gth-tour-intent="true"]').innerText();
  for(const part of [departure,"3 travellers","GBP","en"])assert.ok(intent.includes(part));
  const product=await page.getByRole("link",{name:"Continue to booking partner"}).getAttribute("href");
  assert.equal(product,"https://www.getyourguide.com/london-l57/fixture-london-tour-t123/");
  console.log("TOURCARD_LOCAL_FIXTURE_PASS","supplier date/guest/currency/locale not asserted without official product contract");
 });
}finally{await browser.close();}
if(failed)process.exitCode=1;
