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
// Only test code supplies this DOM. Production continues loading the original SDK.
const sdk=String.raw`(()=>{
 window.__hotelFixture={searches:0,lists:[],inits:0};
 window.LiteAPI={init(options){if(++window.__hotelFixture.inits!==1)throw Error('Duplicate SDK init');window.__hotelFixture.domain=options.domain;},SearchBar:{async create(options){
  window.__hotelFixture.searches++;window.__hotelFixture.currency=new URLSearchParams(options.deepLinkParams).get('currency');
  const root=document.querySelector(options.selector);
  const isNative=root.hasAttribute('data-gth-native-hotel-search');
  if(isNative&&options.onSearchClick)throw Error('Native SearchBar must not override the supplier default');
  const css=document.createElement('style');css.textContent='.search-bar{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:12px;padding:12px;border:1px solid;border-radius:16px}.search-bar label{font:12px sans-serif;display:grid;gap:8px}.search-bar input{font:14px sans-serif;min-width:0;width:100%;padding:10px}.search-button{cursor:pointer;font:600 14px sans-serif}@media(max-width:640px){.search-bar{grid-template-columns:1fr 1fr;padding:10px}.search-bar label:first-child,.search-button{grid-column:1/-1}}';document.head.append(css);
  root.innerHTML='<form class="search-bar"><label>Destination<input class="search-input" value="Mumbai, India"></label><label>Check-in<input class="date-description" type="date" value="2026-12-10"></label><label>Check-out<input type="date" value="2026-12-14"></label><button type="button" class="search-button">Find rooms</button></form>';
  const form=root.querySelector('form'),input=root.querySelector('.search-input');
  let selected=null,sequence=0;
  input.addEventListener('input',()=>{
   selected=null;const ticket=++sequence;
   root.querySelector('.simple-typeahead-list')?.remove();
   if(input.value.trim().length<2)return;
   const xhr=new XMLHttpRequest();
   const endpoint=new URL('/v1/places/search','https://'+window.__hotelFixture.domain);
   endpoint.searchParams.set('query',input.value);endpoint.searchParams.set('language','en');
   xhr.open('GET',endpoint.href);
   xhr.onload=()=>{
    if(ticket!==sequence||xhr.status!==200)return;
    const response=JSON.parse(xhr.responseText);
    if(response.status!=='OK'||!Array.isArray(response.predictions))return;
    const places=response.predictions;
    const list=document.createElement('div');list.className='simple-typeahead-list';list.setAttribute('role','listbox');
    list.style.cssText='position:absolute;left:0;right:0;z-index:100;top:100%;max-height:240px;overflow:auto';form.style.position='relative';
    for(const place of places){
     const option=document.createElement('button');option.type='button';option.setAttribute('role','option');
     option.style.cssText='display:block;width:100%;height:48px;text-align:left';
     option.textContent=place.description;option.onclick=()=>{input.value=place.description;selected=place;list.remove();};list.append(option);
    }
    form.append(list);
   };xhr.send();
  });
  // Simulate the documented supplier click behavior, not a native form submission.
  form.querySelector('.search-button').addEventListener('click',()=>{
   if(selected&&window.__hotelFixture.autocompletePayload){
    window.__hotelFixture.nativeClicks=(window.__hotelFixture.nativeClicks||0)+1;
    const payload=window.__hotelFixture.autocompletePayload;
    if(isNative){
     // Model the documented default navigation; production supplies no callback.
     const url=new URL('/hotels','https://'+window.__hotelFixture.domain);
     const params=new URLSearchParams(options.deepLinkParams);
     params.set('placeId',selected.place_id);params.set('checkin',payload.checkin);
     params.set('checkout',payload.checkout);params.set('occupancies',payload.occupancies);
     url.search=params.toString();window.location.assign(url.href);
    }else options.onSearchClick(payload);
   }
  });
  window.__hotelFixture.search=options.onSearchClick;
 }},HotelsList:{create(options){
  window.__hotelFixture.lists.push(options.placeId);
  const root=document.querySelector(options.selector);root.dataset.fixture='true';
  const city=options.placeId==='ChIJwe1EZjDG5zsRaYxkjY_tpF0'?'Mumbai':'London';
  const grid=document.createElement('div');grid.setAttribute('aria-label',city+' fixture supplier cards');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:16px';
  for(let i=1;i<=3;i++){const card=document.createElement('a');card.href='${HOTEL_BOOKING_ORIGIN}/hotels/fixture-'+i+'?currency='+options.currency;card.style.cssText='display:block;min-height:180px;padding:24px;border:1px solid #ddd;border-radius:16px;background:white;font-size:14px';card.innerHTML='<h3>'+city+' fixture hotel '+i+'</h3><p style="color:#999">QA data, not live inventory</p><strong style="color:black">Fixture price '+options.currency+'</strong><span data-fixture-badge style="display:block;background:rgb(76,175,80);color:white">Supplier badge</span>';grid.append(card);}root.append(grid);
 }}};
})();`;
const fixtures=[{id:"osm-12345",name:"Fixture directory hotel",city:"Mumbai",country:"India",image:"/placeholder.jpg",stars:null,affiliate_link:null,source:"OpenStreetMap",booking_ready:false,category:"hotel"}];
let blockSdk=false;let apiCalls=0;let proxyCalls=0;const unproxied=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.GTH_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const route=async r=>{
 const url=new URL(r.request().url());
 if(url.hostname==="components.liteapi.travel")return blockSdk?r.abort():r.fulfill({contentType:"application/javascript",body:sdk});
 if(url.hostname==="hotel.gthproglobal.com"&&url.pathname==="/v1/places/search"){unproxied.push(url.href);return r.abort();}
 if(url.hostname==="hotel.gthproglobal.com")return r.fulfill({contentType:"text/html",body:"<title>Supplier navigation fixture</title><p>QA handoff target. No booking or payment.</p>"});
 if(url.hostname==="fixture-hotel-photos.invalid")return r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><rect width="480" height="240" fill="#26354c"/><text x="25" y="125" font-family="sans-serif" font-size="22" fill="white">QA fixture photo</text></svg>'});
 if(url.origin===origin){
  if(url.pathname==="/api/hotels/places-search"){proxyCalls++;assert.equal(r.request().resourceType(),"xhr");assert.equal(url.searchParams.get("language"),"en");const query=url.searchParams.get("query").toLowerCase();const places=[{description:"Tokyo, Japan",place_id:"ChIJ51cu8IcbXWARiRtXIothAS4"},{description:"London, UK",place_id:"ChIJdd4hrwug2EcRmSrV3Vo6llI"},{description:"Mumbai, Maharashtra, India",place_id:"ChIJwe1EZjDG5zsRaYxkjY_tpF0"},{description:"Dubai - United Arab Emirates",place_id:"ChIJRcbZaklDXz4RYlEphFBu5r0"}].filter(p=>p.description.toLowerCase().startsWith(query));const predictions=places.map(p=>({...p,reference:p.place_id,structured_formatting:{main_text:p.description.split(/,| - /)[0],secondary_text:p.description.split(/,| - /).slice(1).join(",").trim()}}));return r.fulfill({contentType:"application/json",body:JSON.stringify({predictions,status:predictions.length?"OK":"ZERO_RESULTS"})});}

  if(url.pathname==="/api/hotels/discovery")return r.continue({headers:{...r.request().headers(),"x-vercel-ip-country":"IN","x-vercel-ip-city":"Mumbai","x-vercel-ip-latitude":"19.01","x-vercel-ip-longitude":"72.8"}});
  if(url.pathname==="/api/hotels"){apiCalls++;return r.fulfill({contentType:"application/json",headers:{"X-GTH-Total":"1","X-GTH-Has-More":"false"},body:JSON.stringify(fixtures)});}
  if(url.pathname==="/api/hotels/stats")return r.fulfill({contentType:"application/json",body:JSON.stringify({country:"IN",total:1,categories:{hotel:1},latest_imported_at:null})});
  return r.continue();
 }
 return r.abort();
};
const scenarios=[];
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
  const frame=page.locator('[data-gth-native-hotel-search="true"]');
  await frame.getByRole("button",{name:"Find rooms",exact:true}).waitFor();
  await page.locator('[data-gth-nuitee-supplier-hotels="true"] [data-fixture], [data-gth-nuitee-supplier-hotels="true"][data-fixture]').waitFor();
  assert.equal(apiCalls,before,"booking landing must not query Supabase hotel directory");
  assert.equal(await page.locator('[data-gth-native-hotel-search="true"]').count(),1);
  assert.equal(await page.locator("html").evaluate(()=>window.__hotelFixture.searches),1,"one SDK initialization after hydration");
  assert.equal(await page.locator('[data-gth-nuitee-supplier-hotels="true"]').count(),1,"only the selected supplier list is mounted");
  const palette=await page.locator('[data-gth-nuitee-supplier-hotels="true"] a').first().evaluate(card=>({background:getComputedStyle(card).backgroundColor,title:getComputedStyle(card.querySelector('h3')).color,price:getComputedStyle(card.querySelector('strong')).color,badge:getComputedStyle(card.querySelector('[data-fixture-badge]')).backgroundColor,expectedBackground:getComputedStyle(document.documentElement).getPropertyValue('--bg-soft').trim()}));
  assert.equal(palette.title,palette.price,"SDK black prices and inherited titles share readable theme text");
  assert.equal(palette.badge,"rgb(76, 175, 80)","keep supplier badge colours");
  assert.equal(palette.title,theme==="night"?"rgb(243, 244, 246)":"rgb(17, 24, 39)");
  assert.equal(palette.background,theme==="night"?"rgb(15, 23, 42)":"rgb(242, 245, 250)");
  const inHero=await page.locator('[data-gth-native-hotel-search="true"]').evaluate(e=>!!e.closest('[data-travel-hero="true"]'));assert.equal(inHero,true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`${width}/${theme} overflow`);
  const buttonBox=await frame.getByRole("button",{name:"Find rooms",exact:true}).boundingBox();
  if(width<768)assert.ok(buttonBox.y+buttonBox.height<760,`${width}: primary search must be visible above bottom navigation`);
  assert.equal(await page.locator("html").evaluate(e=>e.classList.contains("dark")),theme==="night");
  await page.getByRole("heading",{name:"Around Mumbai",exact:true}).waitFor();
  const localBox=await page.getByRole("heading",{name:"Around Mumbai",exact:true}).boundingBox(),countryBox=await page.getByRole("heading",{name:"More stays in India",exact:true}).boundingBox();assert.ok(localBox.y<countryBox.y);
  const supplierBox=await page.getByRole("heading",{name:"Find your kind of stay.",exact:true}).boundingBox(),guideBox=await page.getByRole("heading",{name:"Where will you wake up next?",exact:true}).boundingBox();assert.ok(supplierBox.y<guideBox.y,"real supplier hotels appear before destination inspiration");
  await page.screenshot({path:`${evidence}/hotel-${width}-${theme}.png`,fullPage:true});if(width===390||width===1440)await page.screenshot({path:`${evidence}/hotel-${width}-${theme}-viewport.png`});
  await page.getByRole("button",{name:"London, UK",exact:true}).click();await page.getByRole("link",{name:/London fixture hotel 1/}).waitFor();
  assert.equal(await page.locator('[data-gth-nuitee-supplier-hotels="true"]').count(),1);
  await page.getByRole("button",{name:"Mumbai, India",exact:true}).click();await page.getByRole("link",{name:/Mumbai fixture hotel 1/}).waitFor();
  if(width===390&&theme==="night"){
   await page.getByRole("combobox",{name:"Hotel discovery country",exact:true}).selectOption("GB");await page.getByRole("textbox",{name:"Hotel discovery city",exact:true}).fill("London");await page.getByRole("button",{name:"Explore area",exact:true}).click();await page.getByRole("heading",{name:"Around London",exact:true}).waitFor();await page.getByRole("heading",{name:"More stays in United Kingdom",exact:true}).waitFor();
   assert.equal(await page.getByRole("heading",{name:"Around Mumbai",exact:true}).count(),0);await page.getByRole("button",{name:"Explore more in United Kingdom",exact:true}).click();
  }
  for(const link of await page.getByRole("navigation",{name:"Featured travel destinations"}).locator("a").all())assert.match(await link.getAttribute("href"),/^\/hotels\/explore\/[a-z-]+$/);
  await page.getByText("The complete price",{exact:true}).click();await page.getByText(/Compare the total for your dates/).waitFor();
  await page.getByRole("button",{name:"Hotel directory",exact:true}).click();await page.getByText("Fixture directory hotel",{exact:true}).first().waitFor();
  const country=page.getByRole("combobox",{name:"Country",exact:true});assert.equal(await country.evaluate(s=>getComputedStyle(s).colorScheme),theme==="night"?"dark":"light");
  assert.equal(await page.locator('[data-gth-native-hotel-search="true"]').count(),0);
  await page.getByRole("button",{name:"Book a stay",exact:true}).click();await frame.getByRole("button",{name:"Find rooms",exact:true}).waitFor();assert.equal(await page.locator("html").evaluate(()=>window.__hotelFixture.searches),2);assert.equal(await page.locator("html").evaluate(()=>window.__hotelFixture.inits),1);
  await page.getByRole("button",{name:theme==="night"?"Switch to day theme":"Switch to night theme",exact:true}).click();await page.waitForFunction(expected=>document.documentElement.classList.contains('dark')===expected,theme!=="night");
  scenarios.push({width,theme,searchBottom:Math.round(buttonBox.y+buttonBox.height),overflow:false});await page.close();
 }
 const start=new Date(Date.now()+30*86400000).toISOString().slice(0,10),end=new Date(Date.now()+34*86400000).toISOString().slice(0,10);
 const payload={place:{place_id:"ChIJdd4hrwug2EcRmSrV3Vo6llI"},checkin:start,checkout:end,occupancies:Buffer.from(JSON.stringify([{adults:2,rooms:2,children:[6]}])).toString("base64")};
 // User-driven comparison: city selection owns the country, including on app routes.
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);
  await page.goto(origin+surface,{waitUntil:"networkidle"});
  const comparison=page.locator("#compare-hotel-options");
  const city=comparison.getByRole("combobox",{name:"City",exact:true});
  const country=comparison.getByRole("textbox",{name:"Country or region",exact:true});
  for(const [name,code,label] of [["Mumbai","IN","India"],["Tokyo","JP","Japan"]]){
   await city.fill(name.slice(0,3));
   await comparison.getByRole("option",{name:new RegExp(name+" · "+code,"i")}).first().click();
   assert.equal(await country.inputValue(),label+" ("+code+")");
   assert.equal(await comparison.locator('input[name="country"]').inputValue(),code);
   const request=page.waitForRequest(req=>new URL(req.url()).pathname==="/api/hotels/options");
   await comparison.getByRole("button",{name:"Show booking options",exact:true}).click();
   const params=new URL((await request).url()).searchParams;
   assert.equal(params.get("city"),name);assert.equal(params.get("country"),code);
   await comparison.getByRole("heading",{name:"Booking options for "+name+", "+code,exact:true}).waitFor();
  }
  await city.fill("Lon");assert.equal(await country.inputValue(),"");
  assert.equal(await comparison.locator('input[name="country"]').inputValue(),"");
  await comparison.getByRole("option",{name:/London · GB/i}).first().click();
  assert.equal(await country.inputValue(),"United Kingdom (GB)");
  await page.close();
 }
 // Native default navigation contract: real pointer interaction on both hotel routes.
 // This fixture does not establish live supplier availability.
 let nativeAutocompleteFixtureCases=0;
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);await page.addInitScript(t=>localStorage.setItem("theme-mode",t),theme);
  await page.goto(origin+surface,{waitUntil:"networkidle"});
  const frame=page.locator('[data-gth-native-hotel-search="true"]');
  const input=frame.locator(".search-input");
  const selectedPayload={...payload,place:{place_id:width===390?"ChIJ51cu8IcbXWARiRtXIothAS4":"ChIJdd4hrwug2EcRmSrV3Vo6llI"}};
  await page.locator("html").evaluate((_,p)=>{window.__hotelFixture.autocompletePayload=p;},selectedPayload);
  await input.fill(width===390?"Tok":"Lon");
  const destination=width===390?"Tokyo, Japan":"London, UK";
  const option=frame.getByRole("option",{name:destination,exact:true});
  await option.waitFor();
  await option.scrollIntoViewIfNeeded();
  const rect=await option.boundingBox();assert.ok(rect&&rect.y>=0&&rect.y+rect.height<=900);
  await option.click();
  assert.equal(await input.inputValue(),destination);
  assert.equal(await frame.getByRole("listbox").count(),0);
  const navigation=page.waitForURL(/hotel\.gthproglobal\.com\/hotels/);
  await frame.getByRole("button",{name:"Find rooms",exact:true}).click();
  await navigation;
  const target=new URL(page.url());
  assert.equal(target.searchParams.get("placeId"),selectedPayload.place.place_id);
  assert.equal(target.searchParams.get("checkin"),start);assert.equal(target.searchParams.get("checkout"),end);
  nativeAutocompleteFixtureCases++;console.log("NATIVE_DEFAULT_NAVIGATION_FIXTURE_PASS",surface,width,theme);await page.close();
 }
 const bookingTargets=[];
 for(const surface of ["/hotels","/app/hotels"])for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route("**/*",route);await page.goto(origin+surface,{waitUntil:"networkidle"});
  await page.getByRole("combobox",{name:"Hotel display currency",exact:true}).selectOption("USD");await page.waitForURL(/currency=USD/);
  await page.waitForFunction(()=>window.__hotelFixture?.currency==="USD");
  const frame=page.locator('[data-gth-native-hotel-search="true"]');
  await frame.getByRole("button",{name:"Find rooms",exact:true}).waitFor();
  await page.locator("html").evaluate((_,p)=>{window.__hotelFixture.autocompletePayload=p;}, {...payload,occupancies:btoa(JSON.stringify([{adults:2,children:[6]},{adults:2,children:[6]}]))});
  await frame.locator(".search-input").fill("Lon");
  await frame.getByRole("option",{name:"London, UK",exact:true}).click();
  await frame.getByRole("button",{name:"Find rooms",exact:true}).click();
  await page.waitForURL(/hotel\.gthproglobal\.com\/hotels/);
  const u=new URL(page.url());assert.equal(u.searchParams.get("currency"),"USD");assert.equal(u.searchParams.get("checkin"),start);assert.equal(u.searchParams.get("checkout"),end);assert.equal(u.searchParams.get("placeId"),payload.place.place_id);
  const occupancies=JSON.parse(Buffer.from(u.searchParams.get("occupancies"),"base64").toString());assert.equal(occupancies.length,2);assert.deepEqual(occupancies[1].children,[6]);
  bookingTargets.push(u.href);
  await page.close();
 }
 assert.equal(new Set(bookingTargets).size,1,"all desktop/mobile paths must produce the identical supplier URL");
 blockSdk=true;
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.route("**/*",route);await page.goto(origin+"/hotels",{waitUntil:"networkidle"});await page.getByRole("button",{name:"Retry hotel search",exact:true}).waitFor();await page.getByText(/Supplier hotel cards are unavailable/).waitFor();
 assert.match(await page.getByRole("link",{name:"Open secure booking site",exact:true}).getAttribute("href"),/^https:\/\/hotel\.gthproglobal\.com\//);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:evidence+"/supplier-unavailable.png",fullPage:true});
 // Reproduce a stale failed shared script left by a sibling list loader:
 // its error event has already fired before the user clicks Retry.
 await page.evaluate(async src=>{
  if(window.LiteAPI?.SearchBar?.create)throw Error("Blocked fixture unexpectedly loaded SDK");
  document.getElementById("gth-nuitee-hotels-list-sdk")?.remove();
  const stale=document.createElement("script");
  stale.id="gth-nuitee-hotels-list-sdk";stale.src=src;stale.async=true;
  await new Promise((resolve,reject)=>{
   stale.addEventListener("error",resolve,{once:true});
   stale.addEventListener("load",()=>reject(Error("Expected blocked SDK fixture")),{once:true});
   document.head.appendChild(stale);
  });
 },HOTEL_WIDGET_SCRIPT);
 blockSdk=false;
 const retryRequest=page.waitForRequest(req=>req.url()===HOTEL_WIDGET_SCRIPT&&req.resourceType()==="script");
 await page.getByRole("button",{name:"Retry hotel search",exact:true}).click();
 await retryRequest;
 const recovered=page.locator('[data-gth-native-hotel-search="true"]');
 await recovered.getByRole("button",{name:"Find rooms",exact:true}).waitFor();
 assert.equal(await page.locator("script#gth-nuitee-hotels-list-sdk").count(),1);
 assert.equal(await page.getByRole("button",{name:"Retry hotel search",exact:true}).count(),0);
 // Recovery must restore a working pointer selection and default booking handoff.
 await page.locator("html").evaluate((_,p)=>{window.__hotelFixture.autocompletePayload=p;},payload);
 await recovered.locator(".search-input").fill("Lon");
 await recovered.getByRole("option",{name:"London, UK",exact:true}).click();
 const retryNavigation=page.waitForURL(/hotel\.gthproglobal\.com\/hotels/);
 await recovered.getByRole("button",{name:"Find rooms",exact:true}).click();
 await retryNavigation;
 const retryTarget=new URL(page.url());
 assert.equal(retryTarget.searchParams.get("placeId"),payload.place.place_id);
 assert.equal(retryTarget.searchParams.get("checkin"),start);
 assert.equal(retryTarget.searchParams.get("checkout"),end);
 console.log("NATIVE_STALE_SDK_RETRY_AND_HANDOFF_FIXTURE_PASS");
 assert.equal(unproxied.length,0);assert.ok(proxyCalls>=13);const result={status:"PASS",fixtureOnly:true,proxyCalls,nativeAutocompleteFixtureCases,scenarios,mobileHandoff:"PASS: USD, dates, two rooms and child ages retained",desktopResults:"PASS: identical direct hosted handoff on both routes and viewports",fallbackAndRetry:"PASS",bookingLandingDirectoryReads:0,geography:"PASS: city first, country next, manual override, country fallback and private/public cache isolation",warmReferenceAdditionalCalls:referenceAfter.requests-referenceBefore.requests,warmGeoAdditionalCalls:geoAfter.hotels-geoBefore.hotels,evidence};await writeFile(evidence+"/result.json",JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}catch(error){
 for(const context of browser.contexts())for(const page of context.pages()){await page.screenshot({path:evidence+"/failure.png",fullPage:true}).catch(()=>{});await writeFile(evidence+"/failure.txt",(await page.locator("body").innerText().catch(()=>"Unavailable")).slice(0,16000));}
 throw error;
}finally{await browser.close();}

// Run the exact property CTA regressions in the existing local browser workflow.
process.env.GTH_QA_BASE=origin;
await import("./qa-direct-property-marketplace.mjs");
