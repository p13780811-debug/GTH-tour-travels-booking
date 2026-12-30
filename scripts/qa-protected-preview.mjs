// Trusted main-only QA: exact-origin Access authentication, no paid supplier
// requests or automatic affiliate clicks. No trace, HAR or storage export.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync,appendFileSync} from "node:fs";
import {join} from "node:path";
import {resolvePreviewNavigation,isNavigationRedirect} from "./qa-preview-navigation.mjs";

const origin="https://gth-pro-preview-20261126.p13780811.workers.dev";
const env=process.env;
// Never print values or normalize malformed credentials into accepted tokens.
function requireAccessCredential(name){
 const value=env[name];
 if(typeof value!=="string"||value.length===0)throw Error("Protected preview credential missing: "+name+".");
 if(value.length<=10||/[\r\n]/.test(value)||value!==value.trim()||/\s/.test(value))throw Error("Protected preview credential malformed: "+name+".");
 return value;
}
const auth={"CF-Access-Client-Id":requireAccessCredential("CF_ACCESS_CLIENT_ID"),"CF-Access-Client-Secret":requireAccessCredential("CF_ACCESS_CLIENT_SECRET")};
if(!/^[1-9][0-9]*$/.test(env.GTH_QA_PR||"")||!/^[a-f0-9]{40}$/.test(env.GTH_QA_PR_SHA||"")||!/^[a-f0-9-]{36}$/.test(env.GTH_QA_WORKER_VERSION||"")||!["transport","core"].includes(env.GTH_QA_SCOPE))throw Error("Missing verified QA source identity.");
if(!env.GTH_QA_EVIDENCE_DIR||!env.GTH_QA_TOOL_DIR)throw Error("Missing runner paths.");
const evidence=env.GTH_QA_EVIDENCE_DIR;
mkdirSync(evidence,{recursive:true});
const {chromium}=createRequire(join(env.GTH_QA_TOOL_DIR,"package.json"))("playwright");
const report={pr:env.GTH_QA_PR,sha:env.GTH_QA_PR_SHA,workerVersion:env.GTH_QA_WORKER_VERSION,scope:env.GTH_QA_SCOPE,externalInventory:"NOT TESTED — external network blocked",cases:[],links:[],navigation:[],railCards:[],externalBlocked:0,consoleErrors:0};
const safePath=value=>{try{const u=new URL(value,origin);return u.protocol==="https:"?u.origin+u.pathname:"[non-HTTPS]";}catch{return "[invalid]";}};
const forbidden=p=>/^\/api\/(?:hotels\/(?:places-search|rates|price-index|prebook|booking)|payments|checkout|admin|cron|internal)(?:\/|$)/i.test(p);
function sameOrigin(input){
 const u=new URL(input,origin);
 if(u.origin!==origin||u.username||u.password||forbidden(u.pathname))throw Error("Unsafe preview request blocked.");
 return u;
}
async function previewGet(input){
 return fetch(sameOrigin(input),{method:"GET",headers:{...auth,Accept:"text/html,application/json"},redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(20000)});
}
async function handoff(input){
 let u=sameOrigin(input);const hops=[];
 for(let i=0;i<7;i++){
  const r=await previewGet(u);const location=r.headers.get("location");const status=r.status;await r.body?.cancel();
  hops.push({path:u.pathname,status});
  if(status<300||status>=400||!location)throw Error("Expected redirect contract: "+u.pathname+" HTTP "+status);
  const next=new URL(location,u);
  if(next.protocol!=="https:"||next.username||next.password||next.port)throw Error("Unsafe booking redirect.");
  if(next.origin!==origin)return {target:next,hops,external:true};
  if(!next.pathname.startsWith("/go/"))return {target:next,hops,external:false};
  u=sameOrigin(next);
 }
 throw Error("Redirect cycle.");
}
const future=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
const soon=new Date(Date.now()+86400000).toISOString().slice(0,10);
const q=(mode,from,to,date=future,path="/go/transport/marketplace-search")=>path+"?"+new URLSearchParams({mode,from,to,date,people:"2"});
const viewports=[["desktop",1440,900],["tablet",768,1024],["mobile",390,844]];
const routes=["/transport","/transport?view=marketplace","/train","/app/train","/bus","/ferry","/cars","/transfers","/cruises","/travel/airports","/flights","/app/flights",...["train","bus","cars","qeeq","localrent","transfer","kiwitaxi","intui","quick-transfer","other-transfer","airport-train","airport-bus","pass","ferry","cruise","flight","kiwi"].map(s=>"/transport/book/"+s)];
const core=["/","/travel","/hotels","/app/hotels","/flights","/app/flights","/transport","/tours","/real-estate","/tender","/destinations"];
const labels=["Trains","Buses","Car rentals","Airport transfers","Airport trains & buses","Rail passes","Ferries","Cruises","Flights"];
// Structured assertions, not navigable supplier URLs. These expected targets
// are never used to initiate a network request.
const expected=Object.freeze({
 ferry:{host:"www.m2mferries.com",path:"/"},
 phuket:{host:"transport.gthproglobal.com",path:"/en/ferry/phuket/koh-phi-phi"},
 thaiRail:{host:"www.bookaway.com",path:"/train/bangkok/chiang-mai"},
 pune:{host:"transport.gthproglobal.com",path:"/en/train/mumbai-cst/pune-jn"},
 retained:{host:new URL(origin).hostname,path:"/transport"},
});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function safeError(e){
 let s=e instanceof assert.AssertionError?String(e.message).split("\n")[0]:e?.name==="TimeoutError"?"Browser timeout":typeof e?.message==="string"&&/^(Unsafe preview request blocked|Expected redirect contract|Unsafe booking redirect|Redirect cycle|Preview response|Unexpected Access|Wrong page|Unexpected browser navigation|Theme mismatch|No actual browser handoff|Browser runtime exception|Unexpected first-party HTTP)/.test(e.message)?e.message:"Browser operation failed";
 for(const secret of Object.values(auth))s=s.replaceAll(secret,"[redacted]");
 return s.slice(0,220);
}
async function check(name,fn,page){
 try{await fn();report.cases.push({name,status:"PASS"});console.log("PASS",name);}
 catch(e){const reason=safeError(e);report.cases.push({name,status:"FAIL",reason});console.log("FAIL",name,reason);
  if(page&&page.url().startsWith(origin+"/"))await page.screenshot({path:join(evidence,name.replace(/[^a-z0-9-]+/gi,"-").slice(0,110)+"-FAIL.png"),timeout:10000}).catch(()=>{});
 }
}
// Audit public metadata using only same-origin navigation. External images
// stay blocked: record the server-selected URLs before client error removal.
async function inspectSearchPages(page,device,theme){
 const details=[
  ["airport","/travel/airports/nmi"],
  ["project","/real-estate/shri-krishna-kunj-chs-ltd-ae50263e7ad172ba"],
  ["article","/blog/how-to-compare-flight-fares"]
 ];
 if(device==="mobile")for(const [kind,path] of details){
  const label=device+"-"+theme+"-"+kind;
  await check(label,async()=>{
   let finalPath=path;
   if(kind==="project"){
    finalPath=path.replace("/real-estate/","/real-estate/registry/");
    const hit=await resolveNavigation(sameOrigin(path));
    assert.ok(!hit.external && hit.target.href===sameOrigin(finalPath).href,"Legacy project must resolve to its own research page");
   }
   await open(page,finalPath,theme);
   if(kind==="project"){
    await page.locator('main a[href="https://maharera.maharashtra.gov.in/projects-search-result"]').waitFor({state:"visible"});
    const content=await page.locator("main").innerText();
    assert.match(content,/Independent research only/i);
    assert.doesNotMatch(content,/book site visit|request (?:brochure|price|project details|details or a visit)|quick phone enquiry|claim this project/i);
    assert.equal(await page.locator('main a[href*="claim-project"],main a[href*="post-property"]').count(),0);
   }
   await page.locator('meta[name="description"]').first().waitFor({state:"attached"});
   await layout(page);
   const meta=await page.evaluate(()=>({
    title:document.title.trim().length,
    description:document.querySelector('meta[name="description"]')?.content.trim().length,
    canonical:document.querySelector('link[rel="canonical"]')?.href,
    graphs:document.querySelectorAll('script[type="application/ld+json"]').length,
    heading:!!document.querySelector("h1")?.textContent.trim()
   }));
   assert.ok(meta.title&&meta.description&&meta.heading&&meta.graphs,"Missing public metadata");
   assert.equal(new URL(meta.canonical).pathname,finalPath);
   console.log("SEO",label,meta.title,meta.description,meta.graphs);
   await page.screenshot({path:join(evidence,label+".png")});
  },page);
 }
 if(theme!=="day")return;
 if(device==="mobile"){
  for(const [path,expected] of [["/cars","Partner widgets may earn"],["/transfers","Affiliate disclosure: GTH PRO"],["/transport","Photographs are representative"]]){
   await check("snippet"+path.replace("/","-"),async()=>{
    await open(page,path);
    await page.locator("[data-nosnippet]").filter({hasText:expected}).first().waitFor({state:"visible",timeout:15000});
    await layout(page);
   },page);
  }
  // Record the precise HTTP response separately from browser-rendered errors.
  for(const path of ["/attractions/osm/node-10000443466","/attractions/osm/node-0","/mobility/mumbai","/mobility/invalid-city-000000"]){
   const response=await previewGet(path);
   const html=await response.text();
   console.log("CRAWL",path,response.status,"noindex",/name="robots"[^>]+noindex/i.test(html),"record",/Southern Lookout|Mumbai Mobility/i.test(html));
  }
 }
 const path="/flights?flightSearch=BOM"+future.slice(8,10)+future.slice(5,7)+"BKK1";
 await check(device+"-arrival-content",async()=>{
  await open(page,path);
  await layout(page);
  const response=await previewGet(path);
  assert.equal(response.status,200);
  const html=await response.text();
  const summary=await page.evaluate(source=>{
   const doc=new DOMParser().parseFromString(source,"text/html");
   const rail=doc.querySelector("[data-destination-visual-city]");
   if(!rail)return null;
   const images=Array.from(rail.querySelectorAll("article img"),img=>img.getAttribute("src"));
   const offers=rail.querySelectorAll('a[href^="/api/travel/visual-partner?"]');
   return {city:rail.getAttribute("data-destination-visual-city"),photos:images.length,unique:new Set(images).size,links:offers.length};
  },html);
  console.log("ARRIVAL",device,JSON.stringify(summary));
  if(summary){
   assert.equal(summary.city,"Bangkok");
   assert.equal(summary.photos,summary.unique);
   assert.equal(summary.links,summary.photos+2);
  }
 },page);
}

async function layout(page){
 const d=await page.evaluate(()=>{
  const rails=[...document.querySelectorAll('[data-transport-rail="true"]')].map(section=>{
   const row=section.querySelector(".snap-x.overflow-x-auto");
   if(!row)return {width:0,section:1,partial:1};
   const r=row.getBoundingClientRect();let partial=0;
   for(const card of row.children){const b=card.getBoundingClientRect(),overlap=Math.min(r.right,b.right)-Math.max(r.left,b.left);if(overlap>2&&overlap<b.width-2)partial++;}
   return {width:Math.round(r.width),section:Math.round(section.getBoundingClientRect().width),partial};
  });
  return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,rails};
 });
 assert.ok(d.scrollWidth<=d.viewport+2,"Horizontal page overflow");
 for(const rail of d.rails){assert.ok(rail.width>=rail.section-2,"Half-width carousel");assert.equal(rail.partial,0,"Partial carousel card at rest");}
}
const bookingAliasTargets={"/transport/book/cruise":"/cruises","/transport/book/flight":"/flights"};
const navigationCache=new Map();
function resolveNavigation(input){
 const u=sameOrigin(input);
 if(!navigationCache.has(u.href))navigationCache.set(u.href,resolvePreviewNavigation(u,{origin,fetchPage:previewGet,validate:sameOrigin}));
 return navigationCache.get(u.href);
}
async function open(page,path,theme="day",expectedQuery){
 const requested=sameOrigin(path);let target=requested;
 const expectedPath=bookingAliasTargets[requested.pathname];
 // Playwright only intercepts the initial request of a redirect chain.
 // Resolve real HTTP hops outside Chromium, authenticating only exact-origin
 // GETs. Then navigate Chromium directly to the verified final document.
 if(expectedPath){
  const hit=await resolveNavigation(requested);
  report.navigation.push({requested:safePath(requested),hops:hit.hops,target:safePath(hit.target),external:hit.external});
  if(hit.external)throw Error("Unexpected Access or external navigation: "+safePath(hit.target));
  assert.equal(hit.target.pathname,expectedPath,"Wrong booking workspace");
  if(expectedQuery)for(const [key,value] of Object.entries(expectedQuery))assert.equal(hit.target.searchParams.get(key),value,"Booking context lost: "+key);
  target=hit.target;
 }
 const r=await page.goto(target.href,{waitUntil:"domcontentloaded",timeout:30000});
 if(!r||r.status()<200||r.status()>=300)throw Error("Preview response HTTP "+(r?.status()??"unknown"));
 const u=new URL(page.url());
 if(u.origin!==origin)throw Error("Unexpected Access or external navigation.");
 assert.equal(u.pathname,target.pathname,"Wrong page after navigation");
 assert.equal(u.search,target.search,"Booking context lost after navigation");
 if(target.hash)assert.equal(u.hash,target.hash,"Booking section anchor lost");
 await page.locator("body").waitFor({state:"visible",timeout:12000});
 await page.waitForFunction(t=>document.documentElement.classList.contains("dark")===(t==="night"),theme,{timeout:12000}).catch(()=>{throw Error("Theme mismatch");});
}
async function links(page,name){
 const urls=await page.locator("main a[href], [data-transport-rail] a[href]").evaluateAll(nodes=>[...new Set(nodes.map(a=>a.href))]);
 report.links.push({page:name,links:urls.map(safePath)});
}
// Independently specified UI contracts. Actual DOM hrefs are examined, not
// generated from application code. Only first-party booking GETs are fetched;
// external destinations are recorded as unverified and never requested.
const popularCardContracts={
 "Mumbai → Pune":[["train","Mumbai, IN","Pune, IN"],["bus","Mumbai, IN","Pune, IN"]],
 "Tokyo → Kyoto":[["train","Tokyo, JP","Kyoto, JP"]],"London → Edinburgh":[["train","London, GB","Edinburgh, GB"]],"Seoul → Busan":[["train","Seoul, KR","Busan, KR"]],
 "Delhi → Jaipur":[["train","Delhi, IN","Jaipur, IN"],["bus","Delhi, IN","Jaipur, IN"]],
 "Kolkata → Digha":[["bus","Kolkata, IN","Digha, IN"]],"Bangkok → Chiang Mai":[["bus","Bangkok, TH","Chiang Mai, TH"]],"Singapore → Kuala Lumpur":[["bus","Singapore, SG","Kuala Lumpur, MY"]],
 "Dubai self-drive":[["qeeq",null,"Dubai, AE"]],"Goa car rental":[["qeeq",null,"Goa, IN"]],"Bali road trip":[["localrent",null,"Bali, ID"]],"Cape Town road trip":[["qeeq",null,"Cape Town, ZA"]],"London car rental":[["qeeq",null,"London, GB"]],
 "Dubai airport pickup":[["kiwitaxi",null,"Dubai, AE"]],"Singapore airport transfer":[["intui",null,"Singapore, SG"]],"Bangkok private ride":[["quick-transfer",null,"Bangkok, TH"]],"Mumbai airport pickup":[["transfer",null,"Mumbai, IN"]],"Paris airport transfer":[["intui",null,"Paris, FR"]],
 "Tokyo airport rail":[["airport-train",null,"Tokyo, JP"]],"London airport coach":[["airport-bus",null,"London, GB"]],"Singapore airport connections":[["airport-bus",null,"Singapore, SG"]],"Mumbai airport connections":[["airport-bus",null,"Mumbai, IN"]],"Seoul airport rail":[["airport-train",null,"Seoul, KR"]],
 "Phuket → Koh Phi Phi":[["ferry","Phuket, TH","Koh Phi Phi, TH"]],"Andaman island crossings":[["ferry",null,"Andaman, IN"]],"Greek island crossings":[["ferry",null,"Athens, GR"]],"Hong Kong harbour":[["ferry",null,"Hong Kong, HK"]],"Bali island connections":[["ferry",null,"Bali, ID"]],
 "Singapore sailings":[["cruise",null,"Singapore"]],"Dubai cruises":[["cruise",null,"Dubai"]],"Mumbai sailings":[["cruise",null,"Mumbai"]],"Miami cruise holidays":[["cruise",null,"Miami"]],"Mediterranean cruises":[["cruise",null,"Rome"]],
 "Mumbai → Dubai":[["flight","BOM","DXB"]],"London → New York":[["flight","LHR","JFK"]],"Singapore → Bangkok":[["flight","SIN","BKK"]],"Paris → Rome":[["flight","CDG","FCO"]],"Tokyo → Seoul":[["flight","HND","ICN"]],
 "Japan Rail Pass":[["pass",null,null,"japan"]],"Eurail Global Pass":[["pass",null,null,"eurail"]],"Swiss Travel Pass":[["pass",null,null,"swiss"]],"Korea Korail Pass":[["pass",null,null,"korail"]]
};
const genericCardContracts={"Global car rental":"qeeq","Regional car rental":"localrent","Private airport rides":"kiwitaxi","Airport pickups":"intui","Quick transfer search":"quick-transfer","More flight options":"kiwi","Rail travel passes":"pass","Cruise holidays":"cruise","Trains":"train","Buses":"bus","Car rentals":"cars","Airport transfers":"transfer","Airport trains & buses":"airport-bus","Rail passes":"pass","Ferries":"ferry","Cruises":"cruise","Flights":"flight"};
const safeBookingFields=new Set(["from","to","date","returnDate","people","currency","locale","railRegion","pass"]);
async function auditRailCards(page,device,label){
 const cards=await page.locator('[data-transport-rail] a[href]').evaluateAll(nodes=>nodes.map(a=>({title:a.querySelector("h3")?.textContent?.trim()||"",href:a.href,target:a.target})));
 assert.ok(cards.length>0,"No transport booking cards");
 const failures=[];
 for(const card of cards){
  const item={device,category:label,title:card.title.slice(0,100),status:"FAIL"};
  try{
   const u=sameOrigin(card.href);
   item.path=u.pathname;
   assert.equal(card.target,"_blank","Booking card should open a new tab");
   assert.ok(/^\/transport\/book\/[a-z-]+$/.test(u.pathname),"Wrong booking route");
   for(const key of u.searchParams.keys()){assert.ok(safeBookingFields.has(key),"Unexpected booking query key");assert.equal(u.searchParams.getAll(key).length,1,"Duplicate booking query key");}
   const service=u.pathname.split("/").pop(),contracts=popularCardContracts[card.title],generic=genericCardContracts[card.title];
   assert.ok(contracts||generic,"Unmapped booking card: "+item.title);
   if(contracts){
    const expected=contracts.find(c=>c[0]===service);assert.ok(expected,"Wrong service for "+item.title);
    if(expected[1])assert.equal(u.searchParams.get("from"),expected[1],"Wrong card origin");
    if(expected[2])assert.equal(u.searchParams.get("to"),expected[2],"Wrong card destination");
    if(expected[3])assert.equal(u.searchParams.get("pass"),expected[3],"Specific rail pass identity missing");
    item.expected={service,from:expected[1],to:expected[2],pass:expected[3]??null};
   }else assert.equal(service,generic,"Wrong generic booking service");
   const hit=await resolveNavigation(u);
   item.hops=hit.hops;item.target=safePath(hit.target);item.external=hit.external;
   if(hit.external){
    assert.equal(service,"cruise","Unexpected external booking navigation");
    assert.ok(contracts&&u.searchParams.get("to"),"Unexpected external cruise navigation");
    assert.ok(hit.hops.some(h=>h.path==="/cruises"),"Cruise destination bypassed first-party workspace");
    assert.equal(hit.target.hostname,"www.getyourguide.com","Unexpected cruise handoff host");
    assert.equal(hit.target.pathname,"/s/","Unexpected cruise search endpoint");
    assert.equal(hit.target.searchParams.get("q"),u.searchParams.get("to")+" cruise","Wrong cruise search destination");
    assert.equal(hit.target.searchParams.get("partner_id"),"DF3NBKA","Cruise partner attribution missing");
    // Contract verified, but supplier content and inventory remain unverified.
    item.status="HANDOFF_UNVERIFIED";
   }else{
    assert.equal(hit.target.pathname,bookingAliasTargets[u.pathname]??u.pathname,"Wrong final booking page");
    if(service==="flight"){
     if(u.searchParams.get("from"))assert.equal(hit.target.searchParams.get("origin"),u.searchParams.get("from"),"Flight origin lost");
     if(u.searchParams.get("to"))assert.equal(hit.target.searchParams.get("destination"),u.searchParams.get("to"),"Flight destination lost");
    }else if(service==="cruise"&&u.searchParams.get("to"))assert.equal(hit.target.searchParams.get("destination"),u.searchParams.get("to"),"Cruise destination lost");
    item.status="PASS";
   }
  }catch(e){item.reason=safeError(e);failures.push(item.title+": "+item.reason);}
  report.railCards.push(item);
 }
 assert.equal(failures.length,0,failures.slice(0,3).join("; "));
}

async function selectCategory(page,label){
 const nav=page.getByRole("navigation",{name:"Choose transport service",exact:true});
 const button=nav.getByRole("button",{name:label,exact:true});
 const before=page.url();await button.click({timeout:12000});
 for(let i=0;i<30&&(await button.getAttribute("aria-pressed"))!=="true";i++)await sleep(100);
 assert.equal(await button.getAttribute("aria-pressed"),"true","Selected transport category did not activate");
 if(page.url()!==before)throw Error("Unexpected browser navigation on category selection.");
 assert.equal(await nav.locator('button[aria-pressed="true"]').count(),1,"Expected one active category");
}
async function selectStation(page,label,code){
 await page.getByRole("combobox",{name:label,exact:true}).fill(code);
 await page.getByRole("option",{name:new RegExp("\\b"+code+"\\b")}).first().click({timeout:12000});
}
async function waitHandoff(hits,mark){
 for(let i=0;i<65;i++){if(hits.length>mark)return hits[mark];await sleep(200);}
 throw Error("No actual browser handoff observed.");
}
async function checkTarget(hit,expected,external,day=future){
 assert.equal(hit.external,external,"Wrong redirect class");
 assert.equal(hit.target.protocol,"https:","Unsafe redirect protocol");
 assert.equal(hit.target.hostname,expected.host,"Wrong booking host");
 assert.equal(hit.target.pathname,expected.path,"Wrong booking mode or route");
 if(hit.target.hostname==="transport.gthproglobal.com"){assert.equal(hit.target.searchParams.get("date"),day,"Departure date lost");assert.equal(hit.target.searchParams.get("people"),"2","Traveller count lost");}
 if(!external)assert.equal(hit.target.searchParams.get("search"),"unsupported","Unsupported route not retained");
}
async function submit(page,hits,label,from,to,expected,day=future){
 await open(page,"/transport");await selectCategory(page,label);
 assert.equal(await page.locator('[data-gth-ground-result="true"]').count(),0,"Arrival context shown before search");
 const form=page.locator('form[action="/go/transport/marketplace-search"]');
 if(label==="Trains"){
  await selectStation(page,"Departure railway station",from);await selectStation(page,"Arrival railway station",to);
 }else{
  await form.locator('input[name="from"]').fill(from);await form.locator('input[name="to"]').fill(to);
 }
 await form.locator('input[name="date"]').fill(day);
 await form.locator('select[name="people"]').selectOption("2");
 assert.equal(await form.locator('button[type="submit"]').count(),1,"Duplicate search action");
 const mark=hits.length;await form.locator('button[type="submit"]').click();
 await page.locator('[data-gth-ground-result="true"]').waitFor({state:"visible",timeout:12000});
 if(expected)await checkTarget(await waitHandoff(hits,mark),expected,true,day);
 else{await sleep(1000);assert.equal(hits.length,mark,"Unsupported route opened a provider");}
 await layout(page);
}
let browser;
try{
 const ping=await previewGet("/");const status=ping.status;await ping.body?.cancel();
 if(status<200||status>=300)throw Error("Preview response HTTP "+status+" (Access preflight)");
 browser=await chromium.launch({headless:true});
 if(env.GTH_QA_SCOPE==="transport"){
  const contracts=[
   ["mazgaon-ferry",q("ferry","Mazgaon, IN","Alibaug, IN"),expected.ferry,true],
   ["mandwa-return",q("ferry","Mandwa, IN","Mumbai, IN"),expected.ferry,true],
   ["phuket-ferry",q("ferry","Phuket, TH","Koh Phi Phi, TH"),expected.phuket,true],
   ["inland-ferry-blocked",q("ferry","Bangkok, TH","Chiang Mai, TH"),expected.retained,false],
   ["legacy-wrong-mode-blocked",q("ferry","Bangkok","Chiang Mai",future,"/go/12go"),expected.retained,false],
   ["bookaway-train",q("train","Bangkok, TH","Chiang Mai, TH"),expected.thaiRail,true],
   ["india-rail-short",q("train","IN-CSMT","IN-PUNE",soon),expected.retained,false],
   ["india-rail-advance",q("train","IN-CSMT","IN-PUNE"),expected.pune,true],
   ["wrong-country-ferry",q("ferry","Mumbai, GB","Mandwa, IN"),expected.retained,false],
  ];
  for(const [name,path,expected,external] of contracts)await check("contract-"+name,async()=>checkTarget(await handoff(path),expected,external));
 }
 for(const [device,width,height] of viewports){
  const context=await browser.newContext({viewport:{width,height},isMobile:device==="mobile",hasTouch:device!=="desktop",serviceWorkers:"block",ignoreHTTPSErrors:false});
  const hits=[];
  // NEVER set browser/context extraHTTPHeaders. The authenticated fetch is
  // independent of browser redirects; only exact-origin requests receive auth.
  await context.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin||u.username||u.password||!["GET","HEAD"].includes(req.method())||forbidden(u.pathname)){
    report.externalBlocked++;await route.abort("blockedbyclient").catch(()=>{});return;
   }
   try{
    if(u.pathname.startsWith("/go/")&&req.isNavigationRequest()){
     const hit=await handoff(u);hits.push(hit);
     if(hit.external){await route.abort("blockedbyclient");return;}
    }
    const response=await route.fetch({headers:{...await req.allHeaders(),...auth},maxRedirects:0,timeout:20000});
    const location=response.headers().location;
    // Never fulfill a 3xx to Chromium: Playwright will follow it without
    // re-entering this handler. Explicit page opens resolve authenticated
    // same-origin chains first; unexpected redirects remain blocked.
    if(isNavigationRedirect(response.status())){
     const next=location?new URL(location,u):null;
     if(next&&next.origin!==origin)report.externalBlocked++;
     await response.dispose();
     if(req.isNavigationRequest()&&!u.pathname.startsWith("/go/")){
      report.navigation.push({requested:safePath(u),target:next?safePath(next):"[missing]",blocked:true,status:response.status()});
     }
     await route.abort("blockedbyclient");return;
    }
    await route.fulfill({response});
   }catch{await route.abort("failed").catch(()=>{});}
  });
  await context.addInitScript(o=>{if(location.origin===o&&!sessionStorage.getItem("gth-qa-theme")){localStorage.setItem("theme-mode","day");sessionStorage.setItem("gth-qa-theme","1");}},origin);
  const page=await context.newPage();let errors=[];
  page.on("pageerror",()=>errors.push("Browser runtime exception"));
  page.on("console",msg=>{if(msg.type()==="error")report.consoleErrors++;});
  page.on("response",response=>{try{const u=new URL(response.url());if(u.origin===origin&&response.status()>=400&&["document","script","stylesheet"].includes(response.request().resourceType()))errors.push("Unexpected first-party HTTP "+response.status()+" "+u.pathname);}catch{}});
  for(const [i,path] of (env.GTH_QA_SCOPE==="transport"?routes:core).entries()){
   const name=device+"-page-"+i+"-"+path.replace(/[^a-z0-9-]+/gi,"-").slice(0,70);
   errors=[];await check(name,async()=>{await open(page,path);await layout(page);await links(page,name);
    assert.equal(errors.length,0,errors[0]||"Unexpected first-party error");
    await page.screenshot({path:join(evidence,name+".png"),timeout:10000});
   },page);
  }
  if(env.GTH_QA_SCOPE==="transport"){
   for(const label of labels)await check(device+"-category-"+label,async()=>{
    await open(page,"/transport");await selectCategory(page,label);await layout(page);await links(page,device+"-"+label);
    await page.screenshot({path:join(evidence,device+"-category-"+label.replace(/[^a-z0-9]+/gi,"-")+".png"),timeout:10000});
    await auditRailCards(page,device,label);
   },page);
   await check(device+"-flight-exact-itinerary",()=>open(page,"/transport/book/flight?"+new URLSearchParams({from:"BOM",to:"DXB",date:future,people:"2"}),"day",{flightSearch:"BOM"+future.slice(8,10)+future.slice(5,7)+"DXB2"}),page);
   await check(device+"-cruise-exact-destination",()=>open(page,"/transport/book/cruise?"+new URLSearchParams({to:"Singapore"}),"day",{destination:"Singapore"}),page);
   await check(device+"-ferry-submit",()=>submit(page,hits,"Ferries","Mazgaon, IN","Alibaug, IN",expected.ferry),page);
   await check(device+"-wrong-mode-submit",()=>submit(page,hits,"Ferries","Bangkok, TH","Chiang Mai, TH",null),page);
   await check(device+"-train-advance-submit",()=>submit(page,hits,"Trains","CSMT","PUNE",expected.pune),page);
   await check(device+"-train-short-submit",()=>submit(page,hits,"Trains","CSMT","PUNE",null,soon),page);
  }
  if(env.GTH_QA_SCOPE==="core")await inspectSearchPages(page,device,"day");
  await check(device+"-night-theme",async()=>{
   await open(page,"/transport");
   await page.getByRole("button",{name:"Switch to night theme",exact:true}).first().click({timeout:12000});
   await page.waitForFunction(()=>document.documentElement.classList.contains("dark"),undefined,{timeout:12000});
   await layout(page);await page.screenshot({path:join(evidence,device+"-night.png"),timeout:10000});
  },page);
  if(env.GTH_QA_SCOPE==="core")await inspectSearchPages(page,device,"night");
  await context.close();
 }
}catch(e){report.cases.push({name:"audit-preflight-or-runner",status:"FAIL",reason:safeError(e)});console.log("FAIL audit-preflight-or-runner",safeError(e));}
finally{
 if(browser)await browser.close().catch(()=>{});
 const passed=report.cases.filter(c=>c.status==="PASS").length,failed=report.cases.filter(c=>c.status==="FAIL").length;
 report.summary={passed,failed,externalBlocked:report.externalBlocked,railCardsPassed:report.railCards.filter(c=>c.status==="PASS").length,railCardsFailed:report.railCards.filter(c=>c.status==="FAIL").length,railHandoffsUnverified:report.railCards.filter(c=>c.status==="HANDOFF_UNVERIFIED").length};
 writeFileSync(join(evidence,"report.json"),JSON.stringify(report,null,2));
 const summary="# GTH PRO protected preview browser QA\n\nPR #"+report.pr+" · SHA "+report.sha+" · Worker "+report.workerVersion+"\n\n"+passed+" passed; "+failed+" failed.\n\nExternal supplier pages, live inventory, affiliate attribution and supplier widgets are NOT verified. External requests were blocked; exact first-party redirect chains were authenticated hop by hop and final internal pages audited. Rail card hrefs and destination contracts were checked; external handoffs are reported as unverified.\n\n"+report.cases.map(c=>"- "+c.status+" "+c.name+(c.reason?" — "+c.reason:"")).join("\n")+"\n";
 writeFileSync(join(evidence,"report.md"),summary);
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,summary);
 if(failed||!passed)process.exitCode=1;
}
