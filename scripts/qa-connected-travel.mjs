/** Actual Next acceptance with explicit local fixtures. No supplier search,
 * booking/payment API, production database, key or live inventory is used. */
import {createRequire} from "node:module";
import {mkdir,writeFile} from "node:fs/promises";
import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
// Check emitted browser assets after the existing CI build.
const airportRows=JSON.parse(readFileSync(new URL("../src/data/worldwide-airports.json",import.meta.url),"utf8"));
const staticRoot=new URL("../.next/static/",import.meta.url);
const chunks=readdirSync(staticRoot,{recursive:true}).filter(p=>typeof p==="string"&&p.endsWith(".js"));
assert.ok(chunks.length>0,"No emitted Next browser chunks to inspect");
const needles=["AKL","IXB","GRU","NBO","CPT","DOH","ZRH","CCU"].map(code=>JSON.stringify(airportRows.find(row=>row[0]===code)).slice(0,32));
for(const path of chunks){
 const content=readFileSync(new URL(path.replaceAll("\\","/"),staticRoot),"utf8");
 assert.ok(needles.filter(needle=>content.includes(needle)||content.includes(needle.replaceAll('"','\\"'))).length<3,"Worldwide airport dataset leaked into client chunk: "+path);
}
console.log("WORLDWIDE_AIRPORT_CLIENT_CHUNKS_PASS",chunks.length);
const {chromium}=createRequire(import.meta.url)("playwright");
const origin=process.env.GTH_CONNECTED_QA_ORIGIN||"http://127.0.0.1:4212",evidence="/tmp/gth-connected-travel-qa";
assert.equal(new URL(origin).hostname,"127.0.0.1");await mkdir(evidence,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.GTH_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const scenarios=[],errors=[],forbidden=[];let travelRsc=0,hotelDiscovery=0,experienceReads=0,arrivalReads=0,arrivalStatus=200;
// Exercise the same four-night itinerary on every run, including across year boundaries.
const runTime = Date.now();
const dateAtOffset = days => new Date(runTime + days * 86_400_000).toISOString().slice(0, 10);
const checkIn = dateAtOffset(30), checkOut = dateAtOffset(34), visitDate = dateAtOffset(40);
const dayMonth = date => date.slice(8, 10) + date.slice(5, 7);
const departure = dayMonth(checkIn), returning = dayMonth(checkOut);
const dubaiRoundTrip = `/search/BOM${departure}DXB${returning}1`;
const trip=`tripCountry=IN&tripCity=Mumbai&tripStart=${checkIn}&tripEnd=${checkOut}&tripRooms=2&tripAdults=2&tripChildren=4,9&tripCurrency=USD&tripFrom=LHR&tripTo=BOM`;
const avia=String.raw`document.getElementById('tpwl-search').innerHTML='<p>Existing Aviasales fixture</p>';document.getElementById('tpwl-tickets').innerHTML='<p>Existing result container</p>';`;
const arrivalCatalogues=Object.fromEntries(["DMK","RTM"].map(code=>[code,
 JSON.parse(readFileSync(new URL("../public/data/airport-hotels/"+code+".json",import.meta.url),"utf8")).items]));
const cataloguePhotos=new Set(Object.values(arrivalCatalogues).flat().map(hotel=>hotel.image));
const route=async r=>{
 const url=new URL(r.request().url());
 if(url.hostname==="www.aviasales.com")return r.fulfill({contentType:"text/html",body:"<title>Booking handoff fixture</title><p>No search or payment is made.</p>"});
 if(["12go.asia","transport.gthproglobal.com"].includes(url.hostname))return r.fulfill({contentType:"text/html",body:"<title>12Go primary flight handoff fixture</title><p>No search or payment is made.</p>"});
 if(url.hostname==="hotel.gthproglobal.com")return r.fulfill({contentType:"text/html",body:"<title>Hotel booking handoff fixture</title><p>Supplier-hosted search fixture. No live reservations.</p>"});
 if(url.hostname==="components.liteapi.travel")return r.abort();
 if(["tpwidg.com","tpwgts.com"].includes(url.hostname))return r.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:avia});
 if(cataloguePhotos.has(url.href)||url.hostname==="fixture-hotel-photos.invalid"||url.hostname==="app.wegotrip.com")return r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><rect width="480" height="240" fill="#26354c"/><text x="25" y="125" fill="white">Fixture hotel photo</text></svg>'});
 if(url.origin===origin){
  if(url.pathname==="/travel"&&r.request().headers().rsc)travelRsc++;
  if(url.pathname==="/api/hotels/discovery")hotelDiscovery++;
  if(url.pathname==="/api/hotels/places-search"){forbidden.push(url.pathname);return r.abort();}
  if(url.pathname==="/api/travel/experiences")experienceReads++;
  if(url.pathname==="/api/flights/arrival-hotels"&&/^[A-Z]{3}$/.test(url.searchParams.get("iata")||"")&&[...url.searchParams.keys()].length===1){
   arrivalReads++;const airport=airportRows.find(row=>row[0]===url.searchParams.get("iata"));
   return r.fulfill({status:arrivalStatus,contentType:"application/json",body:JSON.stringify({scope:{country:airport?.[3],city:airport?.[2],page:1},nearby:[],items:[],available:true,partial:true,placeId:null})});
  }
  if(url.pathname!=="/api/flights/airport"&&url.pathname!=="/api/flights/airport-search"&&/\/api\/(?:flights|tours|activities)|\/api\/hotels\/reference\/places/.test(url.pathname)){forbidden.push(url.pathname);return r.abort();}
  if(url.pathname==="/api/hotels/discovery")return r.continue({headers:{...r.request().headers(),"x-vercel-ip-country":"IN","x-vercel-ip-city":"Mumbai"}});
  return r.continue();
 }
 if(url.hostname==="api.liteapi.travel"){forbidden.push(url.href);}
 return r.abort();
};
// The supplier SearchBar is deliberately lazy: waiting for a fallback button
// below the fold cannot trigger its IntersectionObserver. Bring its mount into
// view as a traveller would, then require the actual SDK-failure fallback.
async function waitForHotelFallback(page){
 const surface=page.locator('[data-gth-travel-hotel-supplier="direct"]');
 await surface.waitFor({state:"visible"});
 const inline=surface.getByRole("button",{name:"Use inline search",exact:true});
 if(!await surface.locator('[data-gth-travel-stay-search="true"]').count())await inline.click();
 await surface.locator('[data-gth-worldwide-stay-search="true"], [data-gth-travel-stay-search="true"]').first().waitFor({state:"attached"});
 await surface.evaluate(el=>{
  const target=el.querySelector('[data-gth-worldwide-stay-search="true"]')||el;
  target.scrollIntoView({block:"center",behavior:"instant"});
 });
 const fallback=surface.locator('[data-gth-travel-stay-search="true"]');
 await fallback.getByRole("button",{name:"Find rooms",exact:true}).waitFor({state:"visible"});
 await surface.getByText("Worldwide search did not load.",{exact:false}).waitFor({state:"visible"});
 assert.equal(await fallback.count(),1,"one saved-destination fallback after the SDK load failure");
 const worldwide=surface.locator('[data-gth-worldwide-booking-link="true"]');
 await worldwide.waitFor({state:"visible"});
 const destination=new URL(await worldwide.getAttribute("href"));
 assert.equal(destination.hostname,"hotel.gthproglobal.com");assert.equal(destination.pathname,"/");assert.equal(destination.searchParams.has("placeId"),false);
 assert.ok(await worldwide.evaluate(link=>Boolean(link.compareDocumentPosition(link.closest('[data-gth-travel-hotel-supplier]').querySelector('[data-gth-travel-stay-search]'))&Node.DOCUMENT_POSITION_FOLLOWING)));
 return fallback;
}
try{
 assert.ok(JSON.parse(readFileSync(".next/prerender-manifest.json","utf8")).routes["/travel"],"Travel must be statically prerendered for CDN serving");
 for(const width of [320,390,768,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:width<768?844:1000}});page.on("pageerror",error=>errors.push(error.message));
  await page.context().route("**/*",route);await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  await page.goto(origin+"/travel?"+trip,{waitUntil:"networkidle"});
  await page.getByRole("heading",{name:"Around Mumbai",exact:true}).waitFor();
  const discoveryBefore=hotelDiscovery,rscBefore=travelRsc;
  assert.equal(await page.locator("#travel-search [role=tab]").count(),3);
  assert.equal(await page.locator("#travel-search [role=tab]").evaluateAll(tabs=>tabs.every(tab=>document.getElementById(tab.getAttribute('aria-controls')))),true,"all tabs control an existing panel");
  const hotelFallback=await waitForHotelFallback(page);
  assert.equal(await hotelFallback.count(),1,"one saved-destination form after deliberately blocked SDK");
  assert.equal(await hotelFallback.getAttribute("action"),"/travel/stay-search");
  assert.equal(await hotelFallback.locator('[name="tripCurrency"]').inputValue(),"USD");
  assert.equal(await page.locator('[data-gth-native-hotel-search="true"], iframe[title="Worldwide hotel destination, dates and guests"]').count(),0);
  assert.equal(await page.locator('script[data-gth-white-label]').count(),0,"hub must not duplicate the existing flight widget");
  const roomHref=await page.getByRole("link",{name:/See rooms & availability/}).first().getAttribute("href"),hotel=new URL(roomHref);
  assert.equal(hotel.hostname,"hotel.gthproglobal.com");assert.match(hotel.pathname,/lpfixtureIN/);assert.equal(hotel.searchParams.get("checkin"),checkIn);assert.equal(hotel.searchParams.get("currency"),"USD");assert.equal(JSON.parse(atob(hotel.searchParams.get("occupancies"))).length,2);
  assert.equal(await hotelFallback.count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,"no horizontal overflow "+width+theme);
  await page.locator("#travel-search").screenshot({path:evidence+`/hotels-${width}-${theme}.png`});
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:evidence+`/first-view-${width}-${theme}.png`});
  await page.getByRole("tab",{name:"Flights",exact:true}).click();
  await page.getByRole("link",{name:"Search flights",exact:true}).waitFor();
  const flight=new URL(await page.getByRole("link",{name:"Search flights",exact:true}).getAttribute("href"),origin);
  assert.equal(flight.origin,origin);assert.equal(flight.pathname,"/go/marketplace");
  assert.equal(flight.searchParams.get("mode"),"flights");assert.equal(flight.searchParams.get("from"),"LHR");
  assert.equal(flight.searchParams.get("to"),"BOM");assert.equal(flight.searchParams.get("start"),checkIn);assert.equal(flight.searchParams.get("end"),checkOut);
  const worldResponse=await fetch(flight,{redirect:"manual"});assert.equal(worldResponse.status,303);
  const world=new URL(worldResponse.headers.get("location"));assert.equal(world.origin,"https://www.aviasales.com");assert.equal(world.pathname,`/search/LHR${departure}BOM${returning}1`);assert.equal(world.searchParams.get("marker"),"12345");assert.match(worldResponse.headers.get("cache-control")||"",/no-store/);
  assert.equal(flight.searchParams.get("people"),"1");
  const fallback=new URL(await page.getByRole("link",{name:"Advanced flight search",exact:true}).getAttribute("href"));
  assert.equal(fallback.hostname,"www.aviasales.com");
  assert.equal(fallback.pathname,`/search/LHR${departure}BOM${returning}1`);
  assert.equal(await page.getByRole("link",{name:"Continue booking",exact:true}).getAttribute("href"),"https://hotel.gthproglobal.com");
  assert.equal(await page.getByRole("combobox",{name:"From",exact:true}).count(),1);
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:evidence+`/flights-${width}-${theme}.png`});
  await page.getByRole("tab",{name:"Flights",exact:true}).focus();await page.keyboard.press("ArrowRight");
  await page.getByRole("tab",{name:"Experiences",exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('#travel-tab-experiences')?.getAttribute('aria-selected')==='true');
  await page.locator("[data-experience-product]").first().waitFor();assert.ok(await page.locator("[data-experience-product]").count()>=3);
  assert.equal(await page.getByRole("link",{name:/Explore collection/}).count(),4);
  const activities=await page.getByRole("link",{name:"All experiences",exact:true}).getAttribute("href");assert.match(activities,/city=Mumbai/);assert.match(activities,/currency=USD/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,"experience carousel stays inside viewport");
  await page.locator("#travel-search").screenshot({path:evidence+`/experiences-${width}-${theme}.png`});
  await page.getByRole("tab",{name:"Experiences",exact:true}).focus();await page.keyboard.press("Home");
  await page.getByRole("heading",{name:"Around Mumbai",exact:true}).waitFor();
  assert.equal(hotelDiscovery,discoveryBefore,"tab switching must not repeat hotel API reads");assert.equal(travelRsc,rscBefore,"tab switching must not request a server rerender");
  assert.equal(await page.getByRole("tab",{name:"Hotels",exact:true}).getAttribute("aria-selected"),"true");
  const selected=await page.getByRole("tab",{name:"Hotels",exact:true}).evaluate(el=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el).color}));
  assert.equal(selected.background,theme==="day"?"rgb(255, 255, 255)":"rgb(33, 51, 76)");
  assert.deepEqual(await page.locator("#travel-search :is(button,a)").evaluateAll(nodes=>nodes.filter(node=>/nuitee|aviasales|wegotrip|klook|tiqets|kkday|12go/i.test(node.textContent)).map(node=>node.textContent)),[]);
  await page.close();scenarios.push({width,theme,realProductCards:true,destinationCollections:4,flightForm:true,correctTabTheme:true,hotelDates:true,flightsHandoff:true,experienceCity:true,keyboard:true,opaqueOptions:true,noOverflow:true});
 }
 const page=await browser.newPage({viewport:{width:390,height:844}});page.on("pageerror",error=>errors.push(error.message));await page.context().route("**/*",route);
 // A stale shared itinerary must discard the invalid dates and keep a valid currency.
 const staleCheckIn = dateAtOffset(-2), staleCheckOut = dateAtOffset(-1);
 const staleTrip = new URLSearchParams(trip);
 staleTrip.set("tripStart", staleCheckIn);
 staleTrip.set("tripEnd", staleCheckOut);
 await page.goto(origin + "/travel?" + staleTrip, {waitUntil:"networkidle"});
 const staleForm=await waitForHotelFallback(page);
 assert.equal(await staleForm.locator('[name="tripCurrency"]').inputValue(),"USD");
 const recoveredStart=await staleForm.locator('[name="tripStart"]').inputValue(),recoveredEnd=await staleForm.locator('[name="tripEnd"]').inputValue();
 assert.ok(recoveredStart>staleCheckIn&&recoveredEnd>recoveredStart,"expired dates are not silently sent to supplier");
 await page.goto(origin+"/travel?"+trip,{waitUntil:"networkidle"});
 const directForm=await waitForHotelFallback(page);
 assert.equal(await page.getByRole("button",{name:"Find stays",exact:true}).count(),0,"old duplicate hotel form is not rendered");
 await directForm.getByRole("button",{name:"Find rooms",exact:true}).click();
 await page.waitForURL(url=>url.hostname==="hotel.gthproglobal.com"&&url.pathname==="/hotels");
 const supplierHotel=new URL(page.url());
 assert.equal(supplierHotel.searchParams.get("placeId"),"ChIJwe1EZjDG5zsRaYxkjY_tpF0");
 assert.equal(supplierHotel.searchParams.get("checkin"),checkIn);
 assert.equal(supplierHotel.searchParams.get("checkout"),checkOut);
 assert.equal(supplierHotel.searchParams.get("currency"),"USD");
 assert.deepEqual(JSON.parse(atob(supplierHotel.searchParams.get("occupancies"))).map(x=>x.adults),[2,2]);
 assert.ok(!supplierHotel.searchParams.has("city"),"Never invent a supplier placeId from a typed city");
 // Desktop must open exactly the same hosted supplier results (not embed another GTH results page).
 const wide=await browser.newPage({viewport:{width:1440,height:900}});
 wide.on("pageerror",error=>errors.push(error.message));
 await wide.context().route("**/*",route);
 await wide.goto(origin+"/travel?"+trip,{waitUntil:"networkidle"});
 const wideSupplier=await waitForHotelFallback(wide);
 await wideSupplier.getByRole("button",{name:"Find rooms",exact:true}).click();
 await wide.waitForURL(url=>url.hostname==="hotel.gthproglobal.com"&&url.pathname==="/hotels");
 const desktopHotel=new URL(wide.url());
 assert.equal(desktopHotel.searchParams.get("placeId"),supplierHotel.searchParams.get("placeId"));
 assert.equal(desktopHotel.searchParams.get("checkin"),supplierHotel.searchParams.get("checkin"));
 assert.equal(desktopHotel.searchParams.get("checkout"),supplierHotel.searchParams.get("checkout"));
 assert.equal(desktopHotel.searchParams.get("occupancies"),supplierHotel.searchParams.get("occupancies"));
 await wide.close();
 await page.goto(origin+"/travel?"+trip.replace("tripCountry=IN&tripCity=Mumbai","tripCountry=GB&tripCity=London"),{waitUntil:"networkidle"});
 await page.getByRole("heading",{name:"Around London",exact:true}).waitFor();assert.match(page.url(),/tripCity=London/);
 await page.getByRole("tab",{name:"Flights",exact:true}).click();await page.getByRole("tab",{name:"Experiences",exact:true}).click();assert.match(await page.getByRole("link",{name:"All experiences",exact:true}).getAttribute("href"),/city=London/);
 await page.waitForURL(url=>url.searchParams.get("travelMode")==="experiences");
 await page.reload({waitUntil:"networkidle"});assert.equal(await page.getByRole("tab",{name:"Experiences",exact:true}).getAttribute("aria-selected"),"true");
 await page.getByRole("tab",{name:"Flights",exact:true}).click();await page.getByRole("tab",{name:"Experiences",exact:true}).click();assert.match(await page.getByRole("link",{name:"All experiences",exact:true}).getAttribute("href"),/city=London/);
 await page.locator('input[name="tripVisitDate"]').fill(visitDate);await page.getByRole("button",{name:"Find experiences"}).click();await page.waitForURL(url=>url.searchParams.get("tripVisitDate")===visitDate);
 await page.goto(origin+"/travel?tripCity=Dubai",{waitUntil:"networkidle"});
 await waitForHotelFallback(page);
 await page.goto(origin+"/flights",{waitUntil:"networkidle"});await page.getByText("Existing Aviasales fixture",{exact:true}).waitFor();assert.equal(await page.locator("#tpwl-search").count(),1);assert.equal(await page.locator("#flight-comparison form").count(),0);
 const flightNav=page.getByRole("navigation",{name:"Flight search and fare comparison",exact:true});
 await flightNav.getByRole("link",{name:"Compare Fares",exact:true}).click();await page.locator("#flight-comparison form").waitFor();assert.equal(await page.locator("#tpwl-search").count(),0);
 const checkDate=new Date(Date.now()+2*86400000).toISOString().slice(0,10),checkToken="BOM"+checkDate.slice(8,10)+checkDate.slice(5,7)+"BKK1";
 await page.goto(origin+"/flights?flightSearch="+checkToken,{waitUntil:"networkidle"});
 const tripAlternative=new URL(await flightNav.getByRole("link",{name:"Compare Fares ↗",exact:true}).getAttribute("href"));assert.equal(tripAlternative.origin,"https://www.trip.com");assert.equal(tripAlternative.pathname,"/flights/showfarefirst");assert.equal(tripAlternative.searchParams.get("ddate"),checkDate);assert.ok(tripAlternative.searchParams.get("Allianceid")&&tripAlternative.searchParams.get("SID"));
 // Both flight surfaces at mobile and desktop widths: no eager hotel request,
 // desktop-only pinned summary, and clean empty/429 fallback.
 for(const [width,path,status] of [[1440,"/flights",200],[390,"/flights",429],[1440,"/app/flights",200],[390,"/app/flights",429]]){
  arrivalStatus=status;const probe=await browser.newPage({viewport:{width,height:640}});
  probe.on("pageerror",error=>errors.push(error.message));await probe.context().route("**/*",route);
  const beforeArrival=arrivalReads,token="CCU"+checkDate.slice(8,10)+checkDate.slice(5,7)+"RTM1";
  await probe.goto(origin+path+"?flightSearch="+token,{waitUntil:"networkidle"});
  const summary=probe.locator("[data-flight-sticky]");
  const desktop=width>=768;
  const assertHiddenSummary=async()=>{
   await summary.waitFor({state:"hidden"});
   assert.equal(await summary.evaluate(bar=>bar.parentElement.getClientRects().length),0,"hidden summary spacer must have no layout box");
   assert.equal(await summary.evaluate(bar=>bar.parentElement.getBoundingClientRect().height),0,"hidden summary spacer must reserve zero height");
  };
  const assertDesktopSummary=async()=>{
   await summary.waitFor({state:"visible"});
   assert.match(await summary.innerText(),/CCU → RTM/);
   await summary.getByRole("link",{name:"Edit search",exact:true}).waitFor();
   await summary.getByRole("link",{name:"Compare Fares",exact:true}).waitFor();
  };
  if(desktop)await assertDesktopSummary();else await assertHiddenSummary();
  assert.equal(arrivalReads,beforeArrival,"flight arrival fetch must not start on initial load");
  await probe.locator("#flight-airport-hotels").scrollIntoViewIfNeeded();await probe.mouse.wheel(0,80);
  if(desktop)await probe.waitForFunction(()=>{const bar=document.querySelector("[data-flight-sticky]");return bar&&getComputedStyle(bar).position==="fixed"&&bar.getBoundingClientRect().top>=0&&bar.getBoundingClientRect().top<200;});
  else await assertHiddenSummary();
  const cards=probe.locator('[data-flight-hotel-rail] li');
  await cards.nth(5).waitFor();
  assert.equal(await cards.count(),6);
  const nextStays=probe.getByRole("button",{name:"Next stays",exact:true});
  const previousStays=probe.getByRole("button",{name:"Previous stays",exact:true});
  const railEdge=async last=>probe.waitForFunction(last=>{
   const rail=document.getElementById("flight-stays-list");
   const card=(last?rail.lastElementChild:rail.firstElementChild).getBoundingClientRect();
   const bounds=rail.getBoundingClientRect();
   return card.left>=bounds.left-1&&card.right<=bounds.right+1;
  },last);
  await probe.emulateMedia({reducedMotion:"reduce"});
  await railEdge(false);
  for(let i=0;i<(desktop?1:5);i++){
   await nextStays.click();
   if(!desktop)await probe.waitForFunction(index=>{
    const rail=document.getElementById("flight-stays-list");
    return rail.children[index].getBoundingClientRect().right<=rail.getBoundingClientRect().right+1;
   },i+1);
  }
  await railEdge(true);
  await nextStays.waitFor({state:"hidden"});
  await previousStays.click();
  if(desktop)await railEdge(false);
  await probe.locator("#arrival-stay-dates summary").click();
  await probe.locator("#arrival-stay-dates input[type=checkbox]").check();
  for(const card of await cards.all()){
   const photo=await card.locator("img").getAttribute("src");
   const expected=arrivalCatalogues.RTM.find(hotel=>hotel.image===photo);
   assert.ok(expected,"Original Rotterdam supplier photograph");
   assert.equal(await card.locator("h4").innerText(),expected.name);
   const target=new URL(await card.getByRole("link",{name:"Check rooms"}).getAttribute("href"));
   assert.deepEqual([target.protocol,target.host],["https:","hotel.gthproglobal.com"]);
   assert.equal(target.pathname,"/hotels/"+expected.id);
   assert.equal(target.searchParams.get("checkin"),checkDate);
  }
  assert.equal(arrivalReads,beforeArrival+1);assert.equal(await probe.getByText("Hotel profiles could not be checked.",{exact:false}).count(),0);
  await probe.getByRole("link",{name:"View all stays",exact:false}).waitFor();await probe.getByRole("link",{name:"Compare stays",exact:true}).waitFor();
  await probe.screenshot({path:evidence+"/arrival-"+path.split("/").filter(Boolean).join("-")+"-"+width+".png"});
  if(desktop){
   await probe.setViewportSize({width:767,height:640});await assertHiddenSummary();
   await probe.setViewportSize({width:768,height:640});await assertDesktopSummary();
   await probe.setViewportSize({width:390,height:640});await assertHiddenSummary();
  }
  const unmapped="CCU"+checkDate.slice(8,10)+checkDate.slice(5,7)+"YXU1";
  await probe.goto(origin+path+"?flightSearch="+unmapped,{waitUntil:"networkidle"});
  await probe.locator("#flight-airport-hotels").scrollIntoViewIfNeeded();
  await probe.mouse.wheel(0,80);
  await probe.getByText("Explore all stays in London.",{exact:true}).waitFor();
  const cleanArrival=async()=>{
   const copy=await probe.locator("#flight-arrival-marketplace").innerText();
   assert.doesNotMatch(copy,/No airport-nearby photo profiles|limited result|proximity is not confirmed|cached or incomplete|No verified sightseeing|No property photos/i);
  };
  await cleanArrival();
  assert.equal(await probe.locator("[data-flight-hotel-rail] li").count(),0);
  const beforeShortcut=arrivalReads;
  await probe.goto(origin+path+"?origin=CCU&destination=RTM&people=2",{waitUntil:"networkidle"});
  await probe.getByRole("heading",{name:"Plan your arrival in Rotterdam"}).waitFor();
  await probe.locator("[data-flight-hotel-rail] li").first().waitFor({state:"attached"});
  assert.equal(await probe.locator("#arrival-stay-dates input[type=date]").first().inputValue(),"");
  assert.equal(await probe.locator("[data-flight-addon-strip] article").count(),4);
  assert.equal(await probe.locator("[data-flight-addon-strip] article").evaluateAll(nodes=>nodes.every(n=>n.querySelectorAll("a").length===1)),true);
  assert.equal(await probe.locator("main").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(arrivalReads,beforeShortcut);
  await cleanArrival();
  await probe.close();
 }
 arrivalStatus=200;
 await page.goto(origin+"/travel?travelMode=flights",{waitUntil:"networkidle"});
 await page.getByRole("link",{name:"Search flights",exact:true}).click();await page.locator('#travel-search [role="alert"]').waitFor();assert.equal(await page.getByRole("link",{name:"Search flights",exact:true}).getAttribute("href"),"#travel-search");
 const from=page.getByRole("combobox",{name:"From",exact:true}),to=page.getByRole("combobox",{name:"To",exact:true});
 await from.fill("London");await page.keyboard.press("ArrowUp");assert.equal(await from.getAttribute("aria-activedescendant"),await page.getByRole("listbox",{name:"From suggestions",exact:true}).getByRole("option").last().getAttribute("id"));await page.keyboard.press("Escape");
 await from.fill("LHR");await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter");assert.equal(await from.inputValue(),"London (LHR)");
 await to.fill("BOM");await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter");assert.equal(await to.inputValue(),"Mumbai (BOM)");
 await page.locator('input[name="tripStart"]').fill(checkIn);
 let handoff=new URL(await page.getByRole("link",{name:"Search flights",exact:true}).getAttribute("href"),origin);
 assert.equal(handoff.pathname,"/go/marketplace");
 assert.equal(handoff.searchParams.get("from"),"LHR");assert.equal(handoff.searchParams.get("to"),"BOM");
 assert.equal(handoff.searchParams.get("start"),checkIn);assert.equal(handoff.searchParams.has("end"),false);
 const oneWayResponse=await fetch(handoff,{redirect:"manual"});assert.equal(oneWayResponse.status,303);const oneWayTarget=new URL(oneWayResponse.headers.get("location"));assert.equal(oneWayTarget.origin,"https://www.aviasales.com");assert.equal(oneWayTarget.pathname,`/search/LHR${departure}BOM1`);assert.equal(oneWayTarget.searchParams.get("marker"),"12345");
 await page.getByRole("radio",{name:"Round trip",exact:true}).check();assert.equal(await page.getByRole("link",{name:"Search flights",exact:true}).getAttribute("href"),"#travel-search");
 await page.locator('input[name="tripEnd"]').fill(checkOut);
 await page.getByRole("button",{name:"Swap departure and arrival airports"}).click();
 handoff=new URL(await page.getByRole("link",{name:"Search flights",exact:true}).getAttribute("href"),origin);
 assert.equal(handoff.searchParams.get("from"),"BOM");assert.equal(handoff.searchParams.get("to"),"LHR");assert.equal(handoff.searchParams.get("end"),checkOut);
 const fallbackAfterSwap=new URL(await page.getByRole("link",{name:"Advanced flight search",exact:true}).getAttribute("href"));
 assert.equal(fallbackAfterSwap.origin,"https://www.aviasales.com");
 assert.equal(fallbackAfterSwap.pathname,`/search/BOM${departure}LHR${returning}1`);
 await page.getByRole("button",{name:"Plan a flight to Dubai",exact:true}).click();assert.equal(await to.inputValue(),"Dubai (DXB)");
 // Verify the existing provider link before navigating across origins. An external
 // browser popup can remain at url="" temporarily even after DOMContentLoaded.
 const originalLink=page.getByRole("link",{name:"Search flights",exact:true});
 const target=new URL((await originalLink.getAttribute("href"))||"",origin);
 assert.equal(target.origin,origin);
 assert.equal(target.pathname,"/go/marketplace");
 assert.equal(target.searchParams.get("to"),"DXB");
 // Verify the outbound affiliate redirect BEFORE the supplier can consume
 // or clean tracking parameters in its own visible URL.
 const handoffResponse=await fetch(target,{redirect:"manual"});
 assert.equal(handoffResponse.status,303);
 const outbound=new URL(handoffResponse.headers.get("location"));
 assert.equal(outbound.origin,"https://www.aviasales.com");
 assert.equal(outbound.pathname,dubaiRoundTrip);
 assert.equal(outbound.searchParams.get("marker"),"12345");
 // Separately exercise the original 12Go flight endpoint so worldwide routing cannot regress it.
 const twelveGo=await fetch(origin+`/go/transport/search?mode=flight&from=Mumbai&to=Dubai&date=${checkIn}&people=1`,{redirect:"manual"});assert.equal(twelveGo.status,303);const twelveGoTarget=new URL(twelveGo.headers.get("location"));assert.equal(twelveGoTarget.origin,"https://transport.gthproglobal.com");assert.equal(twelveGoTarget.pathname,"/en/flights/mumbai/dubai");assert.equal(twelveGoTarget.searchParams.get("date"),checkIn);assert.equal(twelveGoTarget.searchParams.get("people"),"1");assert.equal(twelveGoTarget.searchParams.has("z"),false);assert.match(twelveGo.headers.get("cache-control")||"",/no-store/);
 assert.match(handoffResponse.headers.get("cache-control")||"",/no-store/);
 const alternate=new URL(await page.getByRole("link",{name:"Advanced flight search",exact:true}).getAttribute("href"));
 assert.equal(alternate.origin,"https://www.aviasales.com");
 assert.equal(alternate.pathname,dubaiRoundTrip);
 const [bookingPage]=await Promise.all([page.waitForEvent("popup"),originalLink.click()]);
 await bookingPage.waitForURL(url=>url.hostname==="www.aviasales.com"&&url.pathname===dubaiRoundTrip,{timeout:15000});
 const supplier=new URL(bookingPage.url());
 assert.equal(supplier.origin,"https://www.aviasales.com");
 assert.equal(supplier.pathname,dubaiRoundTrip);
 // Supplier may strip the public affiliate parameter after attribution.
 await bookingPage.close();
 await page.goto(origin+"/travel?travelMode=experiences&"+trip,{waitUntil:"networkidle"});await page.locator("[data-experience-product]").first().waitFor();
 await page.locator('input[name="tripVisitDate"]').fill(visitDate);await page.getByRole("button",{name:"Find experiences",exact:true}).click();await page.waitForURL(url=>url.searchParams.get("tripVisitDate")===visitDate);assert.equal(new URL(page.url()).searchParams.get("tripEnd"),checkOut);
 const before=await fetch("http://127.0.0.1:4313/__fixture").then(r=>r.json());for(let i=0;i<10;i++)assert.equal((await fetch(origin+"/api/travel/experiences?city=Mumbai")).status,200);const after=await fetch("http://127.0.0.1:4313/__fixture").then(r=>r.json());assert.equal(after.requests,before.requests,"warm gallery views do not repeat public supplier calls");
 await page.close();assert.deepEqual(errors,[]);assert.deepEqual(forbidden,[]);
 const results={scenarios,appliedCityAndReload:true,invalidDraftBlocked:true,airportKeyboardAndSwap:true,oneWayAndRoundTrip:true,visitDateIndependent:true,tabServerRerenders:travelRsc,experienceReads,warmCatalogueAdditionalCalls:after.requests-before.requests,missingCountryHonest:true,hostedHotelSearch:true,originalFlightsRetained:true,paidApiRequests:forbidden,errors,fixtureOnly:true};await writeFile(evidence+"/results.json",JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}
