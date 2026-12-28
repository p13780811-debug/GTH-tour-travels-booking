/** Actual Next/browser acceptance. Supplier SDK and catalogue data are explicit
 * local fixtures: this verifies GTH layout/handoff, not supplier availability. */
import {createRequire} from "node:module";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {HOTEL_BOOKING_ORIGIN,HOTEL_WIDGET_SCRIPT} from "../src/lib/travel/hotel-whitelabel.ts";
const {chromium}=createRequire(import.meta.url)("playwright");
const origin=process.env.GTH_HOTEL_QA_ORIGIN||"http://127.0.0.1:4211";
assert.equal(new URL(origin).hostname,"127.0.0.1");
const evidence="/tmp/gth-hotel-landing-qa";await mkdir(evidence,{recursive:true});
// Existing catalogue fixtures only. Block the SearchBar explicitly to exercise the saved-destination fallback.
const sdk=String.raw`(()=>{
 window.__hotelFixture={lists:[],inits:0};
 window.LiteAPI={init(options){if(++window.__hotelFixture.inits!==1)throw Error('Duplicate SDK init');window.__hotelFixture.domain=options.domain;},HotelsList:{create(options){
  window.__hotelFixture.lists.push(options.placeId);
  const root=document.querySelector(options.selector);root.dataset.fixture='true';
  const city=options.placeId==='ChIJwe1EZjDG5zsRaYxkjY_tpF0'?'Mumbai':'London';
  const grid=document.createElement('div');grid.setAttribute('aria-label',city+' fixture supplier cards');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:16px';
  for(let i=1;i<=3;i++){const card=document.createElement('a');card.href='${HOTEL_BOOKING_ORIGIN}/hotels/fixture-'+i+'?currency='+options.currency;card.style.cssText='display:block;min-height:180px;padding:24px;border:1px solid #ddd;border-radius:16px;background:white;font-size:14px';card.innerHTML='<h3>'+city+' fixture hotel '+i+'</h3><p style="color:#999">QA data, not live inventory</p><strong style="color:black">Fixture price '+options.currency+'</strong><span data-fixture-badge style="display:block;background:rgb(76,175,80);color:white">Supplier badge</span>';grid.append(card);}root.append(grid);
 }}};
})();`;
const fixtures=[{id:"osm-12345",name:"Fixture directory hotel",city:"Mumbai",country:"India",image:"/placeholder.jpg",stars:null,affiliate_link:null,source:"OpenStreetMap",booking_ready:false,category:"hotel"}];
let blockSdk=false;let apiCalls=0;let proxyCalls=0;let sdkRequests=0;const unproxied=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.GTH_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const route=async r=>{
 const url=new URL(r.request().url());
 if(url.hostname==="components.liteapi.travel"){sdkRequests++;return r.abort();}
 if(url.hostname==="hotel.gthproglobal.com"&&url.pathname==="/v1/places/search"){unproxied.push(url.href);return r.abort();}
 if(url.hostname==="hotel.gthproglobal.com"||url.hostname==="www.trip.com")return r.fulfill({contentType:"text/html",body:"<title>Supplier navigation fixture</title><p>QA handoff target. No booking or payment.</p>"});
 if(url.hostname==="fixture-hotel-photos.invalid")return r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><rect width="480" height="240" fill="#26354c"/><text x="25" y="125" font-family="sans-serif" font-size="22" fill="white">QA fixture photo</text></svg>'});
 if(url.origin===origin){
  if(url.pathname==="/api/hotels/places-search"){proxyCalls++;return r.abort();}
  if(url.pathname==="/api/hotels/profiles"){
   const p=new URLSearchParams(r.request().postData()||""),city=p.get("city"),country=p.get("country");
   const stay={checkin:p.get("checkin"),checkout:p.get("checkout"),currency:p.get("currency"),occupancies:Buffer.from(JSON.stringify([{adults:Number(p.get("adults")||2),children:[]}])).toString("base64"),language:"en"};
   const items=Array.from({length:8},(_,i)=>{const id="lp"+(10000+i).toString(16)+"a";return {id,name:city+" fixture hotel "+(i+1),city,address:city+" fixture address "+(i+1),image:"https://fixture-hotel-photos.invalid/"+id+".jpg",stars:i%2===0?5:3,href:HOTEL_BOOKING_ORIGIN+"/hotels/"+id+"?"+new URLSearchParams(stay)};});
   return r.fulfill({contentType:"application/json",body:JSON.stringify({city,country,items,stale:false,exactCity:true,primaryHref:HOTEL_BOOKING_ORIGIN+"/hotels?"+new URLSearchParams(stay)})});
  }

  if(url.pathname==="/api/hotels/discovery")return r.continue({headers:{...r.request().headers(),"x-vercel-ip-country":"IN","x-vercel-ip-city":"Mumbai","x-vercel-ip-latitude":"19.01","x-vercel-ip-longitude":"72.8"}});
  if(url.pathname==="/api/hotels"){apiCalls++;return r.fulfill({contentType:"application/json",headers:{"X-GTH-Total":"1","X-GTH-Has-More":"false"},body:JSON.stringify(fixtures)});}
  if(url.pathname==="/api/hotels/stats")return r.fulfill({contentType:"application/json",body:JSON.stringify({country:"IN",total:1,categories:{hotel:1},latest_imported_at:null})});
  return r.continue();
 }
 return r.abort();
};
const scenarios=[];
const start=new Date(Date.now()+30*86400000).toISOString().slice(0,10),end=new Date(Date.now()+34*86400000).toISOString().slice(0,10);
const formSelector='[data-gth-hotel-search-form="true"]';
async function selectCity(page,name,code){
 const form=page.locator(formSelector);
 await form.getByRole("combobox",{name:"City",exact:true}).fill(name.slice(0,3));
 await form.getByRole("option",{name:new RegExp(name+" · "+code,"i")}).first().click();
 assert.equal(await form.locator('input[name="city"]').inputValue(),name);
 assert.equal(await form.locator('input[name="country"]').inputValue(),code);
 return form;
}
async function selectStay(page,name="Mumbai",code="IN"){
 const form=await selectCity(page,name,code);
 await form.locator('input[name="checkin"]').fill(start);
 await form.locator('input[name="checkout"]').fill(end);
 return form;
}
async function assertTwoActions(page){
 const form=page.locator(formSelector);
 assert.equal(await form.count(),1);
 assert.deepEqual(await form.locator('button[type="submit"]').allTextContents(),["Find rooms","Compare hotels"]);
 assert.equal(await page.locator('[data-gth-hosted-hotel-search="true"]').count(),0,"no duplicate empty hosted link");
 assert.equal(await page.getByRole("button",{name:"Show booking options",exact:true}).count(),0);
 assert.equal(await page.getByRole("heading",{name:"Compare ways to book a stay",exact:true}).count(),0);
 assert.equal(await page.getByRole("combobox",{name:"Hotel display currency",exact:true}).count(),1);
}
function assertStayTarget(target,currency,placeId="ChIJwe1EZjDG5zsRaYxkjY_tpF0"){
 assert.equal(target.origin,HOTEL_BOOKING_ORIGIN);assert.equal(target.pathname,"/hotels");
 assert.equal(target.searchParams.get("language"),"en");assert.equal(target.searchParams.get("currency"),currency);
 assert.equal(target.searchParams.get("placeId"),placeId);
 assert.equal(target.searchParams.get("checkin"),start);assert.equal(target.searchParams.get("checkout"),end);
 assert.deepEqual(JSON.parse(Buffer.from(target.searchParams.get("occupancies"),"base64").toString()),[{adults:2,children:[]}]);
}
try{
 const reference=await fetch(origin+"/api/hotels/reference/currencies");assert.equal(reference.status,200);assert.equal((await reference.json()).source,"nuitee");assert.match(reference.headers.get("cache-control"),/s-maxage=86400/);
 const referenceBefore=await fetch("http://127.0.0.1:4312/__fixture").then(r=>r.json());
 for(let i=0;i<40;i++)assert.equal((await fetch(origin+"/api/hotels/reference/currencies")).status,200);
 const referenceAfter=await fetch("http://127.0.0.1:4312/__fixture").then(r=>r.json());assert.equal(referenceAfter.requests,referenceBefore.requests,"warm reference views cannot repeat upstream API calls");
 assert.equal((await fetch(origin+"/api/hotels/reference/currencies?path=places")).status,400);
 const geoHeaders={"x-vercel-ip-country":"IN","x-vercel-ip-city":"Mumbai","x-vercel-ip-latitude":"19.01","x-vercel-ip-longitude":"72.8"};
 const automatic=await fetch(origin+"/api/hotels/discovery",{headers:geoHeaders});assert.equal(automatic.status,200);assert.match(automatic.headers.get("cache-control"),/private, no-store/);const near=await automatic.json();assert.equal(near.scope.country,"IN");assert.ok(near.nearby.length);assert.ok([...near.nearby,...near.items].every(item=>item.country==="IN"));assert.equal(near.scope.point,undefined);
 const geoBefore=await fetch("http://127.0.0.1:4312/__fixture").then(r=>r.json());
 for(let i=0;i<40;i++)assert.equal((await fetch(origin+"/api/hotels/discovery",{headers:geoHeaders})).status,200);
 const geoAfter=await fetch("http://127.0.0.1:4312/__fixture").then(r=>r.json());assert.equal(geoAfter.hotels,geoBefore.hotels,"warm geo visits reuse the daily profile cache");
 const selected=await fetch(origin+"/api/hotels/discovery?country=GB&city=London",{headers:geoHeaders});assert.match(selected.headers.get("cache-control"),/public/);const selectedData=await selected.json();assert.equal(selectedData.scope.country,"GB");assert.ok([...selectedData.nearby,...selectedData.items].every(item=>item.country==="GB"));
 const countryFallback=await fetch(origin+"/api/hotels/discovery?country=IN&city=Nowhere").then(r=>r.json());assert.equal(countryFallback.nearby.length,0);assert.ok(countryFallback.items.length);
 for(const width of [320,390,430,768,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:width<768?844:1000}});
  await page.route("**/*",route);await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  const before=apiCalls;
  await page.goto(origin+"/hotels",{waitUntil:"networkidle"});
  const frame=page.locator(formSelector);
  await frame.getByRole("button",{name:"Use inline search",exact:true}).click();
  await frame.getByRole("button",{name:"Find rooms",exact:true}).waitFor();
  assert.equal(await page.locator('[data-gth-nuitee-supplier-hotels="true"]').count(),0,"metadata-only landing must not mount rate-list SDK");
  assert.equal(apiCalls,before,"booking landing must not query Supabase hotel directory");
  await assertTwoActions(page);
  assert.ok(sdkRequests>0,"official SearchBar attempted before local fallback");
  await frame.getByText(/Worldwide search could not load/).waitFor();
  const worldwideLink=frame.locator('[data-gth-worldwide-booking-link="true"]');
  await worldwideLink.waitFor({state:"visible"});
  const hosted=new URL(await worldwideLink.getAttribute("href"));
  assert.equal(hosted.origin,HOTEL_BOOKING_ORIGIN);assert.equal(hosted.pathname,"/");assert.equal(hosted.searchParams.has("placeId"),false);
  assert.ok(await worldwideLink.evaluate(link=>Boolean(link.compareDocumentPosition(link.closest('[data-gth-hotel-search-form]').querySelector('form'))&Node.DOCUMENT_POSITION_FOLLOWING)),"native worldwide link precedes the limited saved form");
  assert.equal(await frame.locator('input[name="city"]').inputValue(),"");
  await frame.getByRole("button",{name:"Find rooms",exact:true}).click();
  assert.equal(new URL(page.url()).pathname,"/hotels","empty search must not navigate to supplier");
  assert.equal(await frame.locator("form").evaluate(f=>f.checkValidity()),false);
  assert.equal(await page.locator('[data-gth-nuitee-supplier-hotels="true"]').count(),0);
  const inHero=await frame.evaluate(e=>!!e.closest('[data-travel-hero="true"]'));assert.equal(inHero,true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${width}/${theme} overflow`);
  const buttonBox=await frame.getByRole("button",{name:"Find rooms",exact:true}).boundingBox();
  if(width<768)assert.ok(buttonBox.y+buttonBox.height<760,`${width}: primary search must be visible above bottom navigation`);
  assert.equal(await page.locator("html").evaluate(e=>e.classList.contains("dark")),theme==="night");
  await page.getByRole("heading",{name:"Around Mumbai",exact:true}).waitFor();
  const localBox=await page.getByRole("heading",{name:"Around Mumbai",exact:true}).boundingBox(),countryBox=await page.getByRole("heading",{name:"More stays in India",exact:true}).boundingBox();assert.ok(localBox.y<countryBox.y);
  const guideBox=await page.getByRole("heading",{name:"Where will you wake up next?",exact:true}).boundingBox();assert.ok(countryBox.y<guideBox.y,"metadata previews appear before destination inspiration");
  await page.screenshot({path:`${evidence}/hotel-${width}-${theme}.png`,fullPage:true});if(width===390||width===1440)await page.screenshot({path:`${evidence}/hotel-${width}-${theme}-viewport.png`});
  await selectStay(page,"Mumbai","IN");
  await frame.getByRole("button",{name:"Search hotels",exact:true}).click();
  const profiles=frame.locator('[data-gth-hotel-marketplace-results="true"]');
  await profiles.getByRole("heading",{name:"Hotels in Mumbai, IN",exact:true}).waitFor();
  const grid=profiles.locator('[data-hotel-profile-grid="true"]');
  assert.equal(await grid.locator("article").count(),6);
  assert.equal(await grid.locator("img").count(),6);
  assert.equal(await grid.locator("a").count(),6);
  for(const link of await grid.locator("a").all()){const url=new URL(await link.getAttribute("href"));assert.equal(url.origin,HOTEL_BOOKING_ORIGIN);assert.match(url.pathname,/^\/hotels\/lp[0-9a-f]+$/);assert.equal(url.searchParams.get("checkin"),start);assert.equal(url.searchParams.get("checkout"),end);}
  assert.equal(await profiles.getByText(/Fixture price/).count(),0);
  const nextStay=profiles.getByRole("button",{name:"Next hotel stays",exact:true});
  await nextStay.waitFor({state:"visible"});
  for(let step=0;step<6 && await nextStay.isVisible();step++){
   await nextStay.click();
   await grid.evaluate(el=>new Promise(resolve=>{
    let x=el.scrollLeft,stable=0;
    function check(){
     stable=x===el.scrollLeft?stable+1:0;
     x=el.scrollLeft;
     if(stable>=8)resolve();else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
   }));
  }
  assert.ok(await grid.evaluate(el=>el.lastElementChild.getBoundingClientRect().right<=el.getBoundingClientRect().right+2),"sixth stay reachable");
  await profiles.getByRole("button",{name:"Previous hotel stays",exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await profiles.screenshot({path:evidence+"/stays-"+width+"-"+theme+".png"});
  await profiles.getByRole("button",{name:"Show more loaded hotels"}).click();assert.equal(await grid.locator("article").count(),8);
  await profiles.getByRole("combobox",{name:"Star classification",exact:true}).selectOption("5");assert.equal(await grid.locator("article").count(),4);
  assert.equal(await profiles.getByRole("heading",{name:"Complete your trip in Mumbai"}).count(),1);
  if(width===390&&theme==="night"){
   await page.getByRole("combobox",{name:"Hotel discovery country",exact:true}).selectOption("GB");await page.getByRole("textbox",{name:"Hotel discovery city",exact:true}).fill("London");await page.getByRole("button",{name:"Explore area",exact:true}).click();await page.getByRole("heading",{name:"Around London",exact:true}).waitFor();await page.getByRole("heading",{name:"More stays in United Kingdom",exact:true}).waitFor();
   assert.equal(await page.getByRole("heading",{name:"Around Mumbai",exact:true}).count(),0);await page.getByRole("button",{name:"Explore more in United Kingdom",exact:true}).click();
  }
  for(const link of await page.getByRole("navigation",{name:"Featured travel destinations"}).locator("a").all())assert.match(await link.getAttribute("href"),/^\/hotels\/explore\/[a-z-]+$/);
  await page.getByText("The complete price",{exact:true}).click();await page.getByText(/Compare the total for your dates/).waitFor();
  await page.getByRole("button",{name:"Hotel directory",exact:true}).click();await page.getByText("Fixture directory hotel",{exact:true}).first().waitFor();
  const country=page.getByRole("combobox",{name:"Country",exact:true});assert.equal(await country.evaluate(s=>getComputedStyle(s).colorScheme),theme==="night"?"dark":"light");
  assert.equal(await frame.count(),0);
  await page.getByRole("button",{name:"Book a stay",exact:true}).click();
  if(!await frame.getByRole("button",{name:"Find rooms",exact:true}).isVisible())await frame.getByRole("button",{name:"Use inline search",exact:true}).click();
  await frame.getByRole("button",{name:"Find rooms",exact:true}).waitFor();await assertTwoActions(page);assert.ok(sdkRequests>0);
  await page.getByRole("button",{name:theme==="night"?"Switch to day theme":"Switch to night theme",exact:true}).click();await page.waitForFunction(expected=>document.documentElement.classList.contains('dark')===expected,theme!=="night");
  scenarios.push({width,theme,searchBottom:Math.round(buttonBox.y+buttonBox.height),overflow:false});await page.close();
 }

 const payload={placeId:"ChIJdd4hrwug2EcRmSrV3Vo6llI",checkin:start,checkout:end,occupancies:Buffer.from(JSON.stringify([{adults:2,children:[6]},{adults:2,children:[6]}])).toString("base64"),currency:"USD"};
 // User-driven comparison: city selection owns the country, including on app routes.
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);
  await page.goto(origin+surface,{waitUntil:"networkidle"});
  const comparison=page.locator("#compare-hotel-options");
  await comparison.getByText("Browse hotels and compare stays",{exact:true}).click();
  const city=comparison.getByRole("combobox",{name:"City",exact:true});
  const country=comparison.getByRole("textbox",{name:"Country or region",exact:true});
  for(const [name,code,label,id] of [["Mumbai","IN","India","724"],["Tokyo","JP","Japan","228"]]){
   await selectStay(page,name,code);
   assert.equal(await country.inputValue(),label+" ("+code+")");
   const request=page.waitForRequest(req=>new URL(req.url()).pathname==="/api/hotels/options");
   const navigation=page.waitForURL(url=>url.hostname==="www.trip.com"&&url.pathname==="/hotels/list");
   await comparison.getByRole("button",{name:"Compare hotels",exact:true}).click();
   const params=new URL((await request).url()).searchParams;
   assert.equal(params.get("city"),name);assert.equal(params.get("country"),code);
   assert.equal(params.get("checkin"),start);assert.equal(params.get("checkout"),end);
   await navigation;
   const target=new URL(page.url());assert.equal(target.protocol,"https:");assert.equal(target.searchParams.get("city"),id);
   assert.equal(target.searchParams.get("checkin"),start.replaceAll("-","/"));assert.equal(target.searchParams.get("checkout"),end.replaceAll("-","/"));
   assert.equal(target.searchParams.get("adult"),"2");assert.equal(target.searchParams.get("crn"),"1");assert.equal(target.searchParams.get("curr"),params.get("currency"));
   assert.equal(target.searchParams.get("Allianceid"),"11527727");assert.equal(target.searchParams.get("SID"),"337245420");assert.equal(target.searchParams.get("trip_sub3"),"D21684595");
   await page.goto(origin+surface,{waitUntil:"networkidle"});
   await comparison.getByText("Browse hotels and compare stays",{exact:true}).click();
  }
  await selectCity(page,"Tokyo","JP");
  await city.fill("Lon");assert.equal(await country.inputValue(),"");
  assert.equal(await comparison.locator('input[name="country"]').inputValue(),"");
  await comparison.getByRole("option",{name:/London · GB/i}).first().click();
  assert.equal(await country.inputValue(),"United Kingdom (GB)");
  await page.close();
 }
 // Real GTH navigation contract, not simulated autocomplete or supplier inventory.
 // The existing route interception prevents actual reservation/payment requests.
 let hostedHandoffCases=0;
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  await page.goto(origin+surface+"?currency=USD",{waitUntil:"networkidle"});
  assert.equal(await page.locator('[data-gth-native-hotel-search="true"]').count(),0);
  assert.equal(await page.locator('iframe[title="Worldwide hotel destination, dates and guests"]').count(),0);
  await page.getByText("Browse hotels and compare stays",{exact:true}).click();
  await assertTwoActions(page);
  const city=theme==="day"?"Mumbai":"Dubai",country=theme==="day"?"IN":"AE";
  const placeId=theme==="day"?"ChIJwe1EZjDG5zsRaYxkjY_tpF0":"ChIJRcbZaklDXz4RYlEphFBu5r0";
  const form=await selectStay(page,city,country);
  const picker=form.getByRole("combobox",{name:"Hotel display currency",exact:true});
  await page.waitForFunction(()=>document.querySelector('[aria-label="Hotel display currency"]').value==="USD");
  for(const code of ["INR","GBP"]){
   await picker.selectOption(code);
   await page.waitForFunction(expected=>new URL(location.href).searchParams.get("currency")===expected,code);
   assert.equal(await picker.inputValue(),code);
   assert.equal(await form.locator('input[name="city"]').inputValue(),city);
   assert.equal(await form.locator('input[name="checkin"]').inputValue(),start);
   assert.equal(await form.locator('input[name="checkout"]').inputValue(),end);
  }
  await page.reload({waitUntil:"networkidle"});
  await page.waitForFunction(()=>document.querySelector('[aria-label="Hotel display currency"]').value==="GBP");
  await page.getByRole("button",{name:"Browse hotels and compare stays",exact:true}).click();
  await assertTwoActions(page);
  assert.equal(await picker.inputValue(),"GBP");
  await selectStay(page,city,country);
  const navigation=page.waitForURL(url=>url.origin===HOTEL_BOOKING_ORIGIN);
  const request=page.waitForRequest(req=>new URL(req.url()).pathname==="/api/hotels/options");
  await form.getByRole("button",{name:"Find rooms",exact:true}).click();
  assert.equal(new URL((await request).url()).searchParams.get("currency"),"GBP");
  await navigation;assertStayTarget(new URL(page.url()),"GBP",placeId);
  hostedHandoffCases++;await page.close();
 }
 const bookingTargets=[];
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);
  await page.goto(origin+surface+"?view=booking&"+new URLSearchParams(payload),{waitUntil:"networkidle"});
  const link=page.getByRole("link",{name:"Continue on secure booking site",exact:true});
  const target=new URL(await link.getAttribute("href"));
  assert.equal(target.origin,HOTEL_BOOKING_ORIGIN);assert.equal(target.pathname,"/hotels");
  for(const key of ["placeId","checkin","checkout","currency"])assert.equal(target.searchParams.get(key),payload[key]);
  assert.deepEqual(JSON.parse(Buffer.from(target.searchParams.get("occupancies"),"base64").toString()),[{adults:2,children:[6]},{adults:2,children:[6]}]);
  bookingTargets.push(target.href);await page.close();
 }
 assert.equal(new Set(bookingTargets).size,1,"saved stays preserve the same supplier URL on both surfaces");
 blockSdk=true;
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.route("**/*",route);await page.goto(origin+"/hotels",{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Use inline search",exact:true}).click();
 const direct=(await selectStay(page)).getByRole("button",{name:"Find rooms",exact:true});
 await direct.waitFor();await assertTwoActions(page);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 await page.screenshot({path:evidence+"/supplier-unavailable.png",fullPage:true});
 const navigation=page.waitForURL(url=>url.origin===HOTEL_BOOKING_ORIGIN);await direct.click();await navigation;assertStayTarget(new URL(page.url()),"INR");await page.close();
 const fallback=await browser.newPage({viewport:{width:390,height:844}});await fallback.route("**/*",route);
 await fallback.goto(origin+"/hotels?currency=USD",{waitUntil:"networkidle"});
 await fallback.getByRole("button",{name:"Use inline search",exact:true}).click();
 const fallbackForm=await selectStay(fallback,"Kolkata","IN");
 const fallbackButton=fallbackForm.getByRole("button",{name:"Find rooms",exact:true});
 const fallbackNavigation=fallback.waitForURL(url=>url.origin===HOTEL_BOOKING_ORIGIN);
 await fallbackButton.click();await fallbackNavigation;
 const target=new URL(fallback.url());assert.equal(target.pathname,"/hotels");assert.equal(target.searchParams.get("placeId"),"ChIJZ_YISduC-DkRvCxsj-Yw40M");
 assert.equal(target.searchParams.get("checkin"),start);assert.equal(target.searchParams.get("checkout"),end);assert.equal(target.searchParams.get("currency"),"USD");
 assert.deepEqual(JSON.parse(Buffer.from(target.searchParams.get("occupancies"),"base64").toString()),[{adults:2,children:[]}]);
 await fallback.close();
 assert.equal(unproxied.length,0);assert.equal(proxyCalls,0);assert.ok(sdkRequests>0,"SDK failure branch exercised; no rate-list widget mounted");

 // SearchBar-only integration fixture: the supplier implements these controls and
 // navigation. These assertions do NOT prove live supplier suggestions or inventory.
 const searchBarFixture = String.raw`(()=>{
  let domain="";
  window.LiteAPI={init(options){domain=options.domain;},SearchBar:{create(options){
   if(typeof options.onSearchClick==="function")throw Error("Custom search interceptor must not be installed");
   const root=document.querySelector(options.selector),form=document.createElement("form");
   form.setAttribute("aria-label","QA official SearchBar fixture");
   root.dataset.fixtureCurrency=new URLSearchParams(options.deepLinkParams).get("currency");
   form.style.cssText="display:flex;flex-wrap:wrap;gap:8px;width:650px;max-width:100%;box-sizing:border-box";
   const field=(name,type,value)=>{const label=document.createElement("label");label.textContent=name;label.style.cssText="display:flex;flex:1 1 120px;min-width:0;flex-direction:column";const input=document.createElement("input");input.type=type;input.value=value||"";input.setAttribute("aria-label",name);input.required=true;input.style.cssText="min-width:0;max-width:100%;min-height:44px";label.append(input);form.append(label);return input;};
   const city=field("Destination","search",""),suggestion=document.createElement("button");
   suggestion.type="button";suggestion.textContent="Varanasi QA suggestion";suggestion.hidden=true;form.append(suggestion);
   let selected=false;city.oninput=()=>{selected=false;suggestion.hidden=!city.value.toLowerCase().startsWith("var");};
   suggestion.onclick=()=>{city.value="Varanasi";selected=true;suggestion.hidden=true;};
   const checkin=field("Check-in","date",""),checkout=field("Check-out","date",""),adults=field("Adults","number","2"),rooms=field("Rooms","number","1"),children=field("Child age","number","5");
   const search=document.createElement("button");search.type="submit";search.textContent="Search";search.style.minHeight="44px";form.append(search);root.append(form);
   form.onsubmit=e=>{e.preventDefault();if(!selected)return;const u=new URL("https://"+domain+"/hotels");const params=new URLSearchParams(options.deepLinkParams);params.set("placeId","qa_fixture_varanasi");params.set("checkin",checkin.value);params.set("checkout",checkout.value);params.set("occupancies",btoa(JSON.stringify(Array.from({length:Number(rooms.value)},()=>({adults:Number(adults.value),children:[Number(children.value)]})))));u.search=params.toString();location.assign(u.href);};
  }}};
 })();`;
 // Verify the real controls and outbound navigation without requesting prices.
 for(const [width,theme] of [[390,"day"],[768,"night"],[1440,"day"]]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",r=>{
   const u=new URL(r.request().url());
   if(["propertytrust.gthproglobal.com","mobility.gthproglobal.com"].includes(u.hostname))
    return r.fulfill({contentType:"text/html",body:"Product navigation fixture"});
   return route(r);
  });
  await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  const home=()=>page.goto(origin+"/",{waitUntil:"networkidle"});
  for(const [label,host] of [["Property Trust","propertytrust.gthproglobal.com"],["Mobility","mobility.gthproglobal.com"],["Business tools",new URL(origin).host]]){
   await home();
   await page.getByRole("button",{name:"Software",exact:true}).click();
   const button=page.locator("#gth-software").getByRole("link",{name:label,exact:true});
   await Promise.all([page.waitForURL(u=>u.host===host&&u.pathname===(label==="Business tools"?"/business":"/")),button.click()]);
  }
  await home();
  const transport=page.getByRole("navigation",{name:"GTH PRO platforms",exact:true}).getByRole("link",{name:"Transport",exact:true});
  assert.ok(await transport.evaluate(a=>a.getBoundingClientRect().right<=innerWidth+1));
  await Promise.all([page.waitForURL(u=>u.origin===origin&&u.pathname==="/transport"),transport.click()]);
  await home();
  const stays=page.locator("#home-stays-panel");
  const compare=stays.getByRole("button",{name:"Compare on Trip.com",exact:true});
  assert.equal(await compare.evaluate(b=>getComputedStyle(b).color),await stays.getByRole("button",{name:"Search stays worldwide",exact:true}).evaluate(b=>getComputedStyle(b).color));
  await compare.click();
  await stays.getByRole("combobox",{name:"Destination",exact:true}).fill("Cape");
  await stays.getByRole("option",{name:/Cape Town · ZA/}).first().click();
  await stays.locator('input[name="checkin"]').fill(start);
  await stays.locator('input[name="checkout"]').fill(end);
  await Promise.all([page.waitForURL(u=>u.hostname==="www.trip.com"&&u.pathname==="/hotels/list"),compare.click()]);
  const tripTarget=new URL(page.url());
  assert.equal(tripTarget.searchParams.get("city"),"683");
  assert.equal(tripTarget.searchParams.get("checkin"),start.replaceAll("-","/"));
  await page.goto(origin+"/hotels",{waitUntil:"networkidle"});
  const search=page.getByRole("search",{name:"Search hotel destinations without travel dates"});
  await search.getByRole("searchbox").fill("Cape Town");
  await Promise.all([page.waitForURL(u=>u.origin===HOTEL_BOOKING_ORIGIN&&u.pathname==="/hotels"),search.getByRole("button",{name:"Search",exact:true}).click()]);
  assert.equal(new URL(page.url()).searchParams.get("name"),"Cape Town");
  console.log("Navigation, software and Cape Town handoffs passed",width,theme);
  await page.close();
 }
 const widgetScenarios=[];
 for(const [surface,width] of [["/",390],["/hotels",390],["/app/hotels",390],["/travel?travelMode=hotels",390],["/hotels",768],["/hotels",1440]])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",async request=>{
   if(request.request().url()===HOTEL_WIDGET_SCRIPT)return request.fulfill({contentType:"application/javascript",body:searchBarFixture});
   return route(request);
  });
  await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  await page.goto(origin+surface,{waitUntil:"domcontentloaded"});
  if(surface==="/"&&width<768)await page.getByRole("button",{name:"Where would you like to go?"}).click();
  const root=page.locator('[data-gth-worldwide-stay-search="true"]');
  assert.equal(await root.count(),0,"no SDK mount before explicit request");
  await page.getByRole("button",{name:"Use inline search",exact:true}).click();
  await root.scrollIntoViewIfNeeded();
  const form=root.getByRole("form",{name:"QA official SearchBar fixture"});
  await form.waitFor();assert.equal(await root.count(),1);
  const currency=page.getByRole("combobox",{name:"Hotel display currency",exact:true});
  await currency.selectOption("GBP");
  await page.locator('[data-gth-worldwide-stay-search="true"][data-fixture-currency="GBP"]').waitFor();
  const hostedLink=page.locator('[data-gth-worldwide-booking-link="true"]');
  await hostedLink.waitFor({state:"visible"});
  const hostedUrl=new URL(await hostedLink.getAttribute("href"));assert.equal(hostedUrl.origin,HOTEL_BOOKING_ORIGIN);assert.equal(hostedUrl.searchParams.get("currency"),"GBP");
  const dialog=page.getByRole("dialog",{name:"GTH PRO hotel search"});
  const hostedFrame=page.locator('iframe[title="GTH PRO worldwide stays"]');
  assert.equal(await hostedFrame.count(),0,"hosted page loads only on demand");
  await page.getByRole("button",{name:"Search stays worldwide",exact:true}).click();
  await dialog.waitFor({state:"visible"});
  await hostedFrame.waitFor({state:"visible"});
  assert.equal(await hostedFrame.getAttribute("src"),hostedUrl.href);
  await hostedFrame.contentFrame().getByText("QA handoff target.",{exact:false}).waitFor();
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().width<=innerWidth+1));
  await dialog.getByRole("button",{name:"Close",exact:true}).click();
  await hostedFrame.waitFor({state:"detached"});
  await form.getByRole("searchbox",{name:"Destination"}).fill("Var");
  await form.getByRole("button",{name:"Varanasi QA suggestion"}).click();
  await form.getByLabel("Check-in",{exact:true}).fill(start);await form.getByLabel("Check-out",{exact:true}).fill(end);
  await form.getByLabel("Adults",{exact:true}).fill("2");await form.getByLabel("Rooms",{exact:true}).fill("2");await form.getByLabel("Child age",{exact:true}).fill("6");
  assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().width>=Math.min(innerWidth-80,260)));
  assert.ok(await form.evaluate(el=>Array.from(el.querySelectorAll("input,button:not([hidden])")).every(c=>{const r=c.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1;})));
  const navigation=page.waitForURL(url=>url.origin===HOTEL_BOOKING_ORIGIN&&url.pathname==="/hotels");
  await form.getByRole("button",{name:"Search",exact:true}).click();await navigation;
  const result=new URL(page.url());assert.equal(result.searchParams.get("placeId"),"qa_fixture_varanasi");assert.equal(result.searchParams.get("currency"),"GBP");assert.equal(result.searchParams.get("checkin"),start);assert.equal(result.searchParams.get("checkout"),end);assert.deepEqual(JSON.parse(atob(result.searchParams.get("occupancies"))),[{adults:2,children:[6]},{adults:2,children:[6]}]);
  widgetScenarios.push({surface,width,theme,fixtureOnly:true,oneClick:true});await page.close();
 }
 await writeFile(evidence+"/searchbar-fixture.json",JSON.stringify(widgetScenarios,null,2));
 const retired=await fetch(origin+"/api/hotels/places-search?query=Dubai&language=en",{redirect:"manual"});assert.equal(retired.status,404,"retired API must not return the old 502");
 const result={status:"PASS",fixtureOnly:true,proxyCalls,hostedHandoffCases,scenarios,mobileHandoff:"PASS: hosted search entry and saved stay currency, dates, rooms and child ages retained",desktopResults:"PASS: identical saved stay href",sdkIndependentHandoff:"PASS",bookingLandingDirectoryReads:0,geography:"PASS: city first, country next, manual override, country fallback and private/public cache isolation",warmReferenceAdditionalCalls:referenceAfter.requests-referenceBefore.requests,warmGeoAdditionalCalls:geoAfter.hotels-geoBefore.hotels,evidence};await writeFile(evidence+"/result.json",JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}catch(error){
 for(const context of browser.contexts())for(const page of context.pages()){await page.screenshot({path:evidence+"/failure.png",fullPage:true}).catch(()=>{});await writeFile(evidence+"/failure.txt",(await page.locator("body").innerText().catch(()=>"Unavailable")).slice(0,16000));}
 throw error;
}finally{await browser.close();}

// Run the exact property CTA regressions in the existing local browser workflow.
process.env.GTH_QA_BASE=origin;
await import("./qa-direct-property-marketplace.mjs");
