import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {HOTEL_BOOKING_ORIGIN,HOTEL_WIDGET_SCRIPT} from "../src/lib/travel/hotel-whitelabel.ts";
const base=process.env.GTH_QA_BASE||"http://127.0.0.1:3000",folder="/tmp/gth-app-journey-qa";
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:["--no-sandbox"]});
try{
 for(const width of [390,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(mode=>{if(window===window.top)localStorage.setItem("theme-mode",mode);},theme);
  await page.route(url=>url.protocol==="https:"&&url.host==="www.trip.com"&&url.pathname.startsWith("/partners/ad/"),route=>{
   requests.push(route.request().url());
   return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Trip.com fixture</title><p>Supplier embed fixture — no live offer or booking</p>"});
  });
  await page.goto(base+"/",{waitUntil:"domcontentloaded",timeout:60000});
  assert.equal(await page.locator("[data-trip-affiliate]").count(),0,"Public flagship must not contain app affiliate widgets");
  assert.equal(await page.locator("#pillars").count(),1);
  assert.equal(await page.locator("#pillars > article").count(),4);
  await page.screenshot({path:folder+"/home-"+width+"-"+theme+".png",fullPage:true,timeout:20000});
  assert.equal(await page.getByRole("group",{name:"Booking categories"}).count(),0,"No mid-page booking tabs on flagship");
  await page.goto(base+"/mega-aggregator",{waitUntil:"domcontentloaded",timeout:60000});
  const gateway=page.locator('[data-gth-gateway="true"]');
  assert.equal(await gateway.locator('[data-gateway-hero="true"]').count(),1);
  assert.equal(await gateway.locator('#ecosystem-search form[role="search"]').count(),1);
  assert.equal(await gateway.locator('#ecosystem-pillars article').count(),4);
  await page.waitForFunction(()=>{const img=document.querySelector('[data-gateway-hero="true"] img');return img&&img.complete&&img.naturalWidth>0;});
  const firstImage=await gateway.locator('[data-gateway-hero="true"] img').first().getAttribute("src");
  assert.match(firstImage,/^\/images\/.*\.webp$/);
  const gatewayHero=gateway.locator('[data-gateway-hero="true"]');
  await gatewayHero.getByRole("button",{name:"Pause automatic hero",exact:true}).click();
  await gatewayHero.getByRole("button",{name:"Resume automatic hero",exact:true}).waitFor();
  assert.equal(await gatewayHero.getByRole("button",{name:"Resume automatic hero",exact:true}).getAttribute("aria-pressed"),"true");
  const flightsSlide=gatewayHero.getByRole("button",{name:"Show Flights image",exact:true});
  await flightsSlide.click();
  const flightsLink=gatewayHero.getByRole("link",{name:"Open Flights hub",exact:true});
  await flightsLink.waitFor({state:"visible"});
  assert.equal(await flightsSlide.getAttribute("aria-pressed"),"true");
  assert.equal(await gatewayHero.locator('[data-hero-slide="Flights"]').getAttribute("aria-hidden"),"false");
  assert.equal(await flightsLink.getAttribute("href"),"/flights");
  await page.waitForFunction(()=>{const img=document.querySelector('[data-hero-slide="Flights"] img');return img&&img.complete&&img.naturalWidth>0;});
  await gateway.locator("#ecosystem-services-filter").fill("hotel");
  await gateway.locator("#ecosystem-directory").getByRole("link",{name:"Hotels",exact:true}).waitFor();
  assert.equal(await gateway.locator("#ecosystem-directory").getByRole("link",{name:"Hotels",exact:true}).getAttribute("href"),"/hotels");
  assert.equal(await gateway.locator("#providers a[rel~=sponsored]").count(),5);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await page.screenshot({path:folder+"/ecosystem-"+width+"-"+theme+".png",fullPage:true,timeout:20000});
  // Explicit test fixture: validates rendering and handoff, not live supplier inventory.
  let nearbyRequests=0;
  await page.route("**/api/hotels/discovery",route=>{
   nearbyRequests++;
   return route.fulfill({json:{scope:{country:"IN",city:"Kolkata",page:1},countries:[{code:"IN",name:"India"}],nearby:[{id:"lp12345",name:"Fixture local hotel",city:"Kolkata",country:"IN",address:"Fixture address",image:null,stars:3,latitude:22.57,longitude:88.36}],items:[],hasMore:false,available:true}});
  });
  await page.goto(base+"/app/hotels",{waitUntil:"domcontentloaded",timeout:60000});
  const nearby=page.locator('section[aria-labelledby="hotel-local-title"]');
  await nearby.getByRole("heading",{name:"Fixture local hotel",exact:true}).waitFor({timeout:30000});
  assert.equal(await nearby.getByRole("heading",{name:"Around Kolkata",exact:true}).count(),1);
  const booking=new URL(await nearby.getByRole("link",{name:"See rooms & availability"}).getAttribute("href"));
  assert.equal(booking.hostname,"hotel.gthproglobal.com");
  assert.equal(booking.pathname,"/hotels/lp12345");
  assert.ok(booking.searchParams.get("checkin")&&booking.searchParams.get("checkout")&&booking.searchParams.get("occupancies"));
  assert.ok(nearbyRequests>=1,"App must call automatic discovery without a hardcoded city");
  await page.unroute("**/api/hotels/discovery");
  // Incoming destination context stays on GTH; booking requires an explicit click.
  let automaticHandoffs=0,profileRequests=0,bookingClicks=0;
  const profileBodies=new Set();
  const origin=HOTEL_BOOKING_ORIGIN;
  const start=new Date(Date.now()+30*86400000).toISOString().slice(0,10),end=new Date(Date.now()+34*86400000).toISOString().slice(0,10);
  const legacy="**/api/hotels/booking?*",profileRoute="**/api/hotels/profiles";
  const supplier=url=>url.origin===origin;
  await page.route(legacy,route=>{automaticHandoffs++;return route.abort();});
  await page.context().route(supplier,route=>{bookingClicks++;return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Explicit hotel booking fixture</title>"});});
  await page.route(profileRoute,route=>{
   profileRequests++;
   const p=new URLSearchParams(route.request().postData()||"");
   profileBodies.add(p.toString());
   assert.equal(route.request().method(),"POST");
   assert.equal(p.get("city"),"Tokyo");assert.equal(p.get("country"),"JP");
   assert.equal(p.get("checkin"),start);assert.equal(p.get("checkout"),end);
   const params=new URLSearchParams({checkin:start,checkout:end,currency:p.get("currency")||"INR",occupancies:Buffer.from(JSON.stringify([{adults:2,children:[]}])).toString("base64"),language:"en"});
   const id="lp12345";
   return route.fulfill({json:{city:"Tokyo",country:"JP",items:[{id,name:"Tokyo QA fixture hotel",city:"Tokyo",address:"Fixture address",image:null,stars:4,href:origin+"/hotels/"+id+"?"+params}],stale:false,exactCity:true,primaryHref:origin+"/hotels?"+params}});
  });
  let sdkRequests=0;
  await page.route(HOTEL_WIDGET_SCRIPT,route=>{sdkRequests++;return route.abort();});
  await page.goto(base+"/app/hotels?city=Tokyo&country=JP",{waitUntil:"domcontentloaded",timeout:60000});
  const hotelForm=page.locator('[data-gth-hotel-search-form="true"]');
  // Treat the newly opened inline mount as below the fold, regardless of layout.
  // An explicit click must start the request and fallback without any scrolling.
  await page.evaluate(()=>{
   const observe=IntersectionObserver.prototype.observe;
   IntersectionObserver.prototype.observe=function(target){
    if(target.matches('[data-gth-worldwide-stay-search="true"]'))return;
    return observe.call(this,target);
   };
  });
  const useInline=hotelForm.getByRole("button",{name:"Use inline search",exact:true});
  await useInline.and(page.locator("button:enabled")).waitFor({state:"visible"});
  assert.equal(sdkRequests,0,"The hosted-first form does not load the SDK before opt-in");
  await Promise.all([page.waitForRequest(HOTEL_WIDGET_SCRIPT,{timeout:10000}),useInline.click()]);
  await hotelForm.getByText(/Worldwide search could not load/).waitFor({state:"visible"});
  await hotelForm.getByRole("button",{name:"Search hotels",exact:true}).waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelector('[data-gth-hotel-search-form="true"] input[name="city"]')?.value==="Tokyo"&&document.querySelector('[data-gth-hotel-search-form="true"] input[name="country"]')?.value==="JP");
  assert.equal(new URL(page.url()).pathname,"/app/hotels");
  assert.equal(automaticHandoffs,0);assert.equal(bookingClicks,0);assert.equal(profileRequests,0);
  await hotelForm.locator('input[name="checkin"]').fill(start);
  await hotelForm.locator('input[name="checkout"]').fill(end);
  await hotelForm.getByRole("button",{name:"Search hotels",exact:true}).click();
  const profiles=page.locator('[data-gth-hotel-marketplace-results="true"]');
  await profiles.getByRole("heading",{name:"Tokyo QA fixture hotel",exact:true}).waitFor();
  assert.equal(new URL(page.url()).pathname,"/app/hotels");
  // Next dev can replay mount effects in React Strict Mode. Both requests must
  // carry the identical selected stay; never allow a background or booking call.
  assert.ok(profileRequests>=1&&profileRequests<=2,"One search, at most one development effect replay");
  assert.equal(profileBodies.size,1);assert.equal(automaticHandoffs,0);assert.equal(bookingClicks,0);
  const cta=profiles.getByRole("link",{name:"Check rooms on booking site",exact:true});
  const href=new URL(await cta.getAttribute("href"));
  assert.equal(href.origin,origin);assert.equal(href.pathname,"/hotels/lp12345");
  assert.equal(href.searchParams.get("checkin"),start);assert.equal(href.searchParams.get("checkout"),end);
  assert.deepEqual(JSON.parse(Buffer.from(href.searchParams.get("occupancies"),"base64").toString()),[{adults:2,children:[]}]);
  const hotelPopup=page.waitForEvent("popup");
  await cta.click();
  const hotelBookingPage=await hotelPopup;
  await hotelBookingPage.waitForURL(href.href);
  assert.equal(bookingClicks,1);assert.equal(automaticHandoffs,0);
  assert.ok(profileRequests<=2);assert.equal(profileBodies.size,1);
  await hotelBookingPage.close();
  await page.unroute(profileRoute);await page.unroute(legacy);await page.context().unroute(supplier);
  // Exercise the real transfer component with a deterministic supplier-script
  // response. This proves rendering and tracking, not live provider inventory.
  const transferRequests=[];
  const transferScript=url=>url.protocol==="https:"&&url.hostname==="tpwidg.com"&&url.pathname==="/content"&&url.searchParams.get("promo_id")==="3879";
  await page.context().route(transferScript,route=>{
   transferRequests.push(route.request().url());
   return route.fulfill({contentType:"application/javascript",body:`const form=document.createElement("form");form.setAttribute("aria-label","Transfer provider fixture");const pickup=document.createElement("input");pickup.setAttribute("aria-label","Pickup location");const dropoff=document.createElement("input");dropoff.setAttribute("aria-label","Drop-off location");const button=document.createElement("button");button.type="button";button.textContent="Search transfers";form.append(pickup,dropoff,button);document.currentScript.after(form);`});
  });
  await page.goto(base+"/transport",{waitUntil:"domcontentloaded",timeout:60000});
  // The marketplace category is an in-page selector; only a journey card
  // explicitly opens a dedicated booking workspace in another tab.
  const transportNav=page.getByRole("navigation",{name:"Choose transport service",exact:true});
  const transferTab=transportNav.getByRole("button",{name:"Airport transfers",exact:true});
  await transferTab.waitFor({state:"visible"});
  assert.equal(await page.locator('section[aria-labelledby="transfer-provider-heading"]').count(),0);
  const beforeTabs=page.context().pages().length;
  await transferTab.click();
  const landingWidget=page.locator('section[aria-labelledby="transfer-provider-heading"]');
  await landingWidget.getByRole("button",{name:"Search transfers",exact:true}).waitFor({state:"visible"});
  if(width===390){
   const fit=await landingWidget.getByRole("form",{name:"Transfer provider fixture"}).evaluate(form=>{
    const host=form.parentElement,rect=host.getBoundingClientRect();
    return {left:Math.round(rect.left),width:Math.round(rect.width),overflow:getComputedStyle(host).overflowY,pageFits:document.documentElement.scrollWidth<=innerWidth+1};
   });
   assert.deepEqual(fit,{left:0,width,overflow:"visible",pageFits:true});
  }
  assert.equal(await transferTab.getAttribute("aria-pressed"),"true");
  assert.equal(new URL(page.url()).pathname,"/transport");
  assert.equal(page.context().pages().length,beforeTabs);
  assert.equal(await landingWidget.count(),1);
  const transferCard=page.getByRole("region",{name:"Airport transfers · Popular journeys (inspiration)",exact:true}).getByRole("link",{name:/Mumbai airport pickup/});
  assert.equal(await transferCard.getAttribute("target"),"_blank");
  const cardTarget=new URL(await transferCard.getAttribute("href"),base);
  assert.equal(cardTarget.pathname,"/transport/book/transfer");
  assert.equal(cardTarget.searchParams.get("to"),"Mumbai, IN");
  const [bookingPage]=await Promise.all([page.waitForEvent("popup"),transferCard.click()]);
  await bookingPage.waitForURL(url=>url.pathname==="/transport/book/transfer"&&url.searchParams.get("to")==="Mumbai, IN");
  assert.equal(await bookingPage.locator('[data-transport-booking="true"]').count(),1);
  assert.equal(await landingWidget.count(),1);
  const transferWidget=bookingPage.locator('section[aria-labelledby="transfer-provider-heading"]');
  await transferWidget.getByRole("heading",{name:"Search transfer options",exact:true}).waitFor({state:"visible"});
  const supplierForm=transferWidget.getByRole("form",{name:"Transfer provider fixture",exact:true});
  await supplierForm.getByRole("button",{name:"Search transfers",exact:true}).waitFor({state:"visible"});
  assert.equal(await supplierForm.count(),1);
  assert.equal(await supplierForm.getByRole("textbox",{name:"Pickup location",exact:true}).isVisible(),true);
  assert.equal(await supplierForm.getByRole("textbox",{name:"Drop-off location",exact:true}).isVisible(),true);
  assert.equal(await transferWidget.getByRole("alert").count(),0);
  assert.ok(transferRequests.length>=1,"Selected supplier script must be requested");
  const supplierUrl=new URL(transferRequests[0]);
  assert.equal(supplierUrl.searchParams.get("trs"),"504342");
  assert.equal(supplierUrl.searchParams.get("shmarker"),"417668.gth_transfers_kiwitaxi");
  assert.equal(supplierUrl.searchParams.get("campaign_id"),"1");
  assert.equal(supplierUrl.searchParams.get("promo_id"),"3879");
  await bookingPage.getByRole("button",{name:"Find Transfers",exact:true}).waitFor();
  const transferForm=bookingPage.locator('#journey-search form[action="/go/transport/reserve"]');
  assert.equal(await transferForm.locator('input[name="mode"]').inputValue(),"transfer");
  await bookingPage.waitForFunction(mode=>document.documentElement.classList.contains("dark")===(mode==="night"),theme);
  assert.equal(await transferForm.locator('button[type="submit"]').count(),1);
  await transferForm.locator('input[name="from"]').fill("Mumbai");await transferForm.locator('input[name="to"]').fill("Pune");
  await transferForm.getByRole("button",{name:"Tomorrow",exact:true}).click();
  const departure=await transferForm.locator('input[name="date"]').inputValue();
  const handoff=await page.request.get(base+"/go/transport/reserve?"+new URLSearchParams({mode:"transfer",from:"Mumbai",to:"Pune",date:departure,people:"1"}),{maxRedirects:0});
  assert.equal(handoff.status(),303);
  const target=new URL(handoff.headers().location);
  assert.deepEqual([target.protocol,target.host],["https:","transport.gthproglobal.com"]);assert.equal(target.pathname,"/en/taxi/mumbai/pune");assert.equal(target.searchParams.get("date"),departure);assert.equal(target.searchParams.get("people"),"1");
  const jr=await page.request.get(base+"/go/transport/reserve?pass=japan",{maxRedirects:0});assert.equal(jr.status(),303);assert.ok(["tp.media","www.klook.com"].includes(new URL(jr.headers().location).hostname));
  const card=bookingPage.locator("#route-explorer article").first();
  await card.waitFor();
  const colors=await card.evaluate(el=>{
    const canvas=document.createElement("canvas");canvas.width=canvas.height=1;const ctx=canvas.getContext("2d");
    function rgba(c){ctx.clearRect(0,0,1,1);ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];}
    function composite(f,b){const a=f[3]/255;return [0,1,2].map(i=>f[i]*a+b[i]*(1-a)).concat(255);}
    let bg=[255,255,255,255],ancestors=[];for(let n=el;n;n=n.parentElement)ancestors.unshift(n);
    for(const n of ancestors)bg=composite(rgba(getComputedStyle(n).backgroundColor),bg);
    const fg=composite(rgba(getComputedStyle(el.querySelector("h3")).color),bg);
    function lum(c){return c.slice(0,3).map(x=>x/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[0.2126,0.7152,0.0722][i],0);}
    const a=lum(fg),b=lum(bg);return {contrast:(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05),background:b};
  });
  assert.ok(colors.contrast>=3,"Route heading must remain readable: "+JSON.stringify(colors));
  if(theme==="night")assert.ok(colors.background<0.5,"Night card must not be white");
  await bookingPage.screenshot({path:folder+"/transport-"+width+"-"+theme+".png",fullPage:true,timeout:20000});
  await bookingPage.close();
  await page.context().unroute(transferScript);
  // Deterministic native-widget contract fixture: no actual fare/provider calls.
  await page.route(/https:\/\/(?:tpwidg|tpwgts)\.com\/wl_web\/main\.js/,route=>route.fulfill({contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:`document.querySelector('#tpwl-search').innerHTML='<button type="submit">Search flights</button>';document.querySelector('#tpwl-tickets').innerHTML='<button>Select</button><button>Filters</button>';`}));
  for(const flightPath of ["/flights","/app/flights"]){
   await page.goto(base+flightPath,{waitUntil:"domcontentloaded",timeout:60000});
   const nav=page.getByRole("navigation",{name:"Flight search and fare comparison",exact:true});
   await nav.getByRole("link",{name:"Search Flights",exact:true}).waitFor();
   assert.equal(await page.locator("#tpwl-search").count(),1);
   assert.equal(await page.locator("#tpwl-tickets").count(),1);
   assert.equal(await page.locator("#flight-comparison form").count(),0);
   await page.locator("#tpwl-tickets button.gth-btn-gold").filter({hasText:"Select"}).waitFor();
   assert.equal(await page.locator("#tpwl-tickets button.gth-btn-gold").filter({hasText:"Filters"}).count(),0);
   const actual=await page.locator("#tpwl-tickets button.gth-btn-gold").evaluate(async node=>{
    const probe=document.createElement("button");probe.className="gth-btn-gold";document.body.append(probe);
    const palette=el=>{const style=getComputedStyle(el);return [style.backgroundImage,style.backgroundColor,style.color];};
    // Force initial style calculation, then wait for real finite colour transitions.
    // Never compare an intermediate transition colour to the settled theme.
    try {
     palette(node);palette(probe);
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     await Promise.allSettled([...node.getAnimations(),...probe.getAnimations()].filter(a=>Number.isFinite(a.effect?.getTiming().iterations)).map(a=>a.finished));
     return {actual:palette(node),expected:palette(probe)};
    } finally {probe.remove();}
   });
   assert.deepEqual(actual.actual,actual.expected,"Native action reuses central palette");
   await nav.getByRole("link",{name:"Compare Fares",exact:true}).click();
   await page.locator("#flight-comparison form").waitFor();
   assert.equal(await page.locator("#tpwl-search").count(),0,"Only one active search interface");
   assert.equal(await page.locator("#flight-comparison form").count(),1);
   const d=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
   const token="BOM"+d.slice(8,10)+d.slice(5,7)+"BKK1";
   await page.goto(base+flightPath+"?flightSearch="+token,{waitUntil:"domcontentloaded",timeout:60000});
   const target=new URL(await nav.getByRole("link",{name:"Compare Fares ↗",exact:true}).getAttribute("href"));
   assert.equal(target.hostname,"www.trip.com");assert.equal(target.pathname,"/flights/showfarefirst");
   assert.equal(target.searchParams.get("dcity"),"bom");assert.equal(target.searchParams.get("acity"),"bkk");
   assert.equal(target.searchParams.get("ddate"),d);assert.ok(target.searchParams.get("Allianceid")&&target.searchParams.get("SID"));
   assert.equal(await page.locator("#tpwl-search").count(),1);
   assert.equal(await page.locator("#tpwl-tickets").count(),1);
   assert.match(await nav.getByRole("link",{name:"Search Flights",exact:true}).getAttribute("href"),/flightSearch=/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,"Flight workspace must not overflow");
  }
  // Deterministic geo fixture verifies UI selection, not supplier inventory.
  await page.route("**/api/marketplace/geo",r=>r.fulfill({json:{country:"IN",city:"Mumbai"}}));
  await page.goto(base+"/app",{waitUntil:"domcontentloaded",timeout:60000});
  const command=page.locator("#ecosystem-search");
  await command.getByRole("search",{name:"GTH PRO Home search",exact:true}).waitFor({state:"visible"});
  assert.equal(await command.getByRole("search",{name:"GTH PRO Home search",exact:true}).count(),1);
  await page.waitForFunction(()=>{const b=document.querySelector('button[aria-label="App currency"]');return b&&!b.disabled;});
  const flightsTab=command.getByRole("button",{name:"Flights",exact:true});
  await flightsTab.click();
  assert.equal(await flightsTab.getAttribute("aria-pressed"),"true");
  assert.equal(await command.getByRole("button",{name:"Hotels",exact:true}).getAttribute("aria-pressed"),"false");
  assert.equal(await command.locator('[aria-pressed="true"]').count(),1,"One active service");
  await flightsTab.evaluate(async node=>{
   const finite=node.getAnimations().filter(animation=>Number.isFinite(animation.effect?.getTiming().iterations));
   await Promise.allSettled(finite.map(animation=>animation.finished));
  });
  const palette=await flightsTab.evaluate(node=>{
   const probe=document.createElement("button");probe.className="gth-btn-gold";probe.hidden=true;document.body.append(probe);
   const appearance=element=>{const s=getComputedStyle(element);return [s.backgroundImage,s.backgroundColor,s.color];};
   const result={actual:appearance(node),expected:appearance(probe)};probe.remove();return result;
  });
  assert.deepEqual(palette.actual,palette.expected,"The selected service follows the original global Day/Night palette");
  // Compact Home selects intent; the existing flight page owns the full form.
  await command.getByRole("searchbox",{name:"What would you like to find?",exact:true}).fill("Mumbai to New York");
  await command.getByRole("button",{name:"Search GTH PRO",exact:true}).click();
  await page.waitForURL(url=>url.pathname==="/app/flights");
  const market=page.locator("#flight-comparison form");
  if(!await market.count())await page.getByRole("navigation",{name:"Flight search and fare comparison"}).getByRole("link",{name:"Compare Fares",exact:true}).click();
  await market.getByRole("combobox",{name:"From",exact:true}).fill("BOM");
  await market.getByRole("option").filter({hasText:"BOM"}).first().click();
  await market.getByRole("combobox",{name:"To",exact:true}).fill("JFK");
  await market.getByRole("option").filter({hasText:"JFK"}).first().click();
  assert.equal(await market.locator('input[type="hidden"][name="origin"]').inputValue(),"BOM");
  assert.equal(await market.locator('input[type="hidden"][name="destination"]').inputValue(),"JFK");
  await page.unroute("**/api/marketplace/geo");
  for(const path of ["/app","/travel/deals"]){
   await page.goto(base+path,{waitUntil:"domcontentloaded",timeout:60000});
   if(path==="/app"){
    const extra=page.locator("details").filter({has:page.locator("summary",{hasText:"More travel options"})});
    assert.equal(await extra.count(),1,"The original supplier integration remains in Home");
    assert.equal(await page.locator("[data-trip-affiliate] iframe").count(),0,"No supplier frame loads before the customer opens it");
    await extra.locator("summary").click();
   }
   const widget=page.locator("[data-trip-affiliate]");
   await widget.scrollIntoViewIfNeeded({timeout:30000});
   const iframe=widget.locator("iframe");
   await iframe.waitFor({timeout:30000});
   assert.equal(await iframe.count(),1);
   const rect=await iframe.boundingBox();
   assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width+1,"iframe must fit");
   const source=new URL(await iframe.getAttribute("src"));
   assert.deepEqual([source.protocol,source.host],["https:","www.trip.com"]);
   assert.equal(source.search,"?Allianceid=11527727&SID=337245420&trip_sub1=");
   if(width===390)assert.equal(source.pathname,"/partners/ad/SB21695284");
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,"page must not overflow");
   if(path==="/travel/deals"){
    if(width===1440){
     for(const [label,id] of [["Wide partner panel","S21695214"],["Large partner panel","HS21695543"]]){
      await widget.getByRole("button",{name:label,exact:true}).click();
      await widget.locator("iframe#"+id).waitFor();
      assert.equal(await widget.locator("iframe").count(),1);
     }
    }else{
     assert.ok(await widget.getByRole("button",{name:"Large partner panel"}).isDisabled());
    }
   }
   await widget.screenshot({path:folder+"/trip-widget-"+(path==="/"?"home":path.replaceAll("/","-"))+"-"+width+"-"+theme+".png",timeout:20000});
  }
  assert.ok(requests.length>=2,"fixture received supplier frame requests");
  assert.deepEqual(errors,[],"No page errors");
  await page.close();
 }
 console.log("PASS: Trip.com widget fixtures, 390/1440, day/night, clean flagship, app/deals, exact tracking and single frame.");
}finally{await browser.close();}
