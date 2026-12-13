import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";

const base=process.env.GTH_QA_BASE||"http://127.0.0.1:3000",folder="/tmp/gth-app-journey-qa/";
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:["--no-sandbox"]});
try{
 // First-party flagship cards. Keep external media and supplier activity isolated.
 for(const width of [390,768,1440])for(const mode of ["day","night"]){
  const preview=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  await preview.addInitScript(value=>localStorage.setItem("theme-mode",value),mode);
  await preview.route("**/*",r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await preview.goto(base+"/",{waitUntil:"domcontentloaded"});
  const picks=preview.locator("#home-picks");
  const next=preview.getByRole("button",{name:"Next picks",exact:true});
  await next.waitFor();
  assert.equal(await picks.locator("li a").count(),8);
  const photos=await picks.locator("img").evaluateAll(async images=>Promise.all(images.map(async image=>{
   image.loading="eager";
   await image.decode();
   return image.naturalWidth>0?image.currentSrc:null;
  })));
  assert.equal(photos.length,8);
  assert.ok(photos.every(Boolean));
  assert.equal(new Set(photos).size,8);
  assert.ok(await picks.locator("a").evaluateAll(links=>links.every(link=>link.origin===location.origin)));
  assert.ok(await preview.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await picks.scrollIntoViewIfNeeded();
  await preview.screenshot({path:folder+"discovery-"+width+"-"+mode+".png"});
  await next.click();
  await preview.waitForFunction(()=>document.getElementById("home-picks").scrollLeft>0);
  await preview.getByRole("button",{name:"Previous picks",exact:true}).click();
  await preview.waitForFunction(()=>document.getElementById("home-picks").scrollLeft<=1);
  await preview.close();
 }
 // Regression: users arriving on the public mobile flagship or Ecosystem can
 // visibly enter the unified app and their device-local Research Desk.
 const linksContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const linksPage=await linksContext.newPage();
 await linksPage.goto(base+"/",{waitUntil:"domcontentloaded",timeout:60000});
 const flagshipLinks=linksPage.getByRole("region",{name:"GTH PRO app and Research Desk shortcuts"});
 assert.ok(await flagshipLinks.getByRole("link",{name:"Open GTH PRO App Home"}).isVisible());
 assert.ok(await flagshipLinks.getByRole("link",{name:"My Research Desk"}).isVisible());
 await flagshipLinks.getByRole("link",{name:"Open GTH PRO App Home"}).click();
 await linksPage.waitForURL(url=>url.pathname==="/app");
 await linksPage.getByRole("heading",{name:"GTH PRO Home"}).waitFor({timeout:25000});
 await linksPage.getByLabel("App currency",{exact:true}).waitFor({state:"visible"});
 assert.ok(await linksPage.getByLabel("App currency",{exact:true}).isVisible());
 await linksPage.getByRole("link",{name:"Website homepage",exact:true}).click();
 await linksPage.waitForURL(base+"/");
 await linksPage.goto(base+"/maldives-elite-escape",{waitUntil:"domcontentloaded",timeout:60000});
 const browserNav=linksPage.getByRole("navigation",{name:"GTH PRO mobile navigation",exact:true});
 // The existing app/site boundary deliberately performs a full document
 // reload to select the correct affiliate scripts. Wait for that document,
 // not just the intermediate SPA URL or bottom-navigation update.
 const appDocument=linksPage.waitForEvent("load");
 await browserNav.getByRole("link",{name:"App Home",exact:true}).click();
 await appDocument;
 await linksPage.getByRole("heading",{name:"GTH PRO Home"}).waitFor({timeout:25000});
 await linksPage.waitForFunction(()=>{const b=document.querySelector('button[aria-label="App currency"]');return b&&!b.disabled;});
 await linksPage.waitForURL(base+"/app");
 const appNav=linksPage.getByRole("navigation",{name:"GTH PRO app navigation",exact:true});
 assert.equal(await appNav.getByRole("link",{name:"Explore",exact:true}).getAttribute("aria-current"),"page");
 await linksPage.goto(base+"/mega-aggregator",{waitUntil:"domcontentloaded",timeout:60000});
 const ecosystemLinks=linksPage.getByRole("navigation",{name:"GTH PRO app and Research Desk"});
 assert.ok(await ecosystemLinks.getByRole("link",{name:"Open GTH PRO App Home"}).isVisible());
 await ecosystemLinks.getByRole("link",{name:"My Research Desk"}).click();
 await linksPage.getByRole("heading",{name:"Everything you saved. One place."}).waitFor({timeout:25000});
 await linksPage.screenshot({path:folder+"research-desk-entry-390.png",fullPage:true});
 await linksContext.close();
 for(const width of [320,360,390,428]){
  const context=await browser.newContext({viewport:{width,height:820},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  await page.goto(base+"/app",{waitUntil:"domcontentloaded",timeout:60000});
  await page.getByRole("heading",{name:"GTH PRO Home"}).waitFor({timeout:25000});
  // The former two prominent shortcuts must remain immediately accessible.
  const homeShortcuts=page.getByRole("navigation",{name:"GTH PRO Home and Research Desk shortcuts"});
  assert.equal(await homeShortcuts.count(),1,"Only one paired shortcut row on /app");
  const exploreShortcut=homeShortcuts.getByRole("link",{name:"Explore All Services"});
  const deskShortcut=homeShortcuts.getByRole("link",{name:"My Research Desk"});
  assert.ok(await exploreShortcut.isVisible());
  assert.ok(await deskShortcut.isVisible());
  assert.equal(await exploreShortcut.getAttribute("href"),"/app/explore");
  assert.equal(await deskShortcut.getAttribute("href"),"/app/board");
  const deskBounds=await page.getByLabel("App currency",{exact:true}).boundingBox();
  assert.ok(deskBounds && deskBounds.y < 120,"Locale picker must remain near the top of the screen");

  await page.getByRole("heading",{name:"Your everyday essentials",exact:true}).waitFor({timeout:25000});
  const services=page.locator('[data-marketplace-services]');
  for(const [name,href] of [["Hotels","/app/hotels"],["Flights","/app/flights"],["Real Estate","/app/property"],["Tenders","/app/tenders"],["Tickets","/app/services/tickets"]]){
   const link=services.getByRole("link",{name:new RegExp(name)});
   assert.ok(await link.isVisible());
   assert.equal(await link.getAttribute("href"),href);
  }
  assert.equal(await page.locator('form[action="/app/search"]').count(),1);
  assert.ok(await page.getByLabel("App currency",{exact:true}).isVisible());
  assert.ok(await page.getByLabel("App language",{exact:true}).isVisible());
  assert.ok(await page.getByRole("searchbox",{name:"What would you like to find?"}).isVisible());
  await page.getByRole("heading",{name:"Tours & activities",exact:true}).waitFor({state:"visible",timeout:30000});
  const bottomNav=page.getByRole("navigation",{name:"GTH PRO app navigation",exact:true});
  assert.equal(await bottomNav.count(),1);
  const bottomFlights=bottomNav.getByRole("link",{name:"Flights",exact:true});
  assert.ok(await bottomFlights.isVisible(),"The bottom mobile Flights icon must be visible");
  assert.equal(await bottomFlights.getAttribute("href"),"/app/flights","Bottom Flights must not open Hotels");
  assert.equal(await page.getByRole("tablist",{name:"GTH PRO service categories"}).count(),0);
  assert.equal(await page.getByRole("navigation",{name:"Popular ecosystem destinations"}).count(),0);
  const dimensions=await page.evaluate(()=>({screen:window.innerWidth,document:document.documentElement.scrollWidth}));
  assert.ok(dimensions.document<=dimensions.screen+2,`Root horizontal overflow at ${width}px: ${JSON.stringify(dimensions)}`);
  if(width===390){
   const hero=page.locator("[data-app-editorial-hero]");
   const rect=await hero.boundingBox();
   assert.ok(rect&&rect.height>50,"Home hero must be visible");
   await page.evaluate(()=>window.scrollTo(0,0));
   const y=Math.round(rect.y+rect.height*0.45);
   const x=Math.round(rect.x+rect.width-20);
   const session=await context.newCDPSession(page);
   await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
   for(let step=1;step<=8;step++){
    await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:y-step*19}]});
    await page.waitForTimeout(30);
   }
   await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   await page.waitForTimeout(450);
   const moved=await page.evaluate(()=>window.scrollY);
   assert.ok(moved>15,"Finger drag on the editorial hero must scroll vertically; received "+moved);
   await page.getByRole("region",{name:"GTH Worldwide Stays hotel cards"}).waitFor({state:"visible",timeout:30000});
   assert.equal(await page.getByRole("region",{name:"Hotels around your area",exact:true}).count(),1,
     "Home must use genuine geo-aware supplier content instead of a fixed-city widget or editorial hotel replacement");
   assert.equal(await page.locator('[data-gth-compact-hotel-booking="true"]').count(),0);
   assert.ok(await page.getByRole("link",{name:"Find stays",exact:true}).count()>0,"The genuine booking search remains reachable");
   await page.screenshot({path:folder+"app-home-390.png",fullPage:true});
   await bottomFlights.tap();
   await page.waitForURL(url=>url.pathname==="/app/flights",{timeout:25000});
   await page.waitForFunction(()=>document.title.includes("Flights"));
   assert.equal(new URL(page.url()).pathname,"/app/flights");
  }
  await context.close();
 }
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await ctx.newPage();
 // The same existing service engines must handle global search: no endless
 // Explore re-render and no non-bookable hotel directory for "Goa hotel".
 await page.goto(base+"/app/search?q=Goa+hotel",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:/Discover Hotels\s*Around the World/,level:1}).waitFor({timeout:25000});
 assert.ok(page.url().includes("/app/hotels?view=booking&city=Goa"),page.url());
 await page.goto(base+"/app/explore?q=hotels+in+Goa",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:/Discover Hotels\s*Around the World/,level:1}).waitFor({timeout:25000});
 assert.ok(page.url().includes("view=booking&city=Goa"),page.url());
 await page.goto(base+"/app/search?q=road+construction+tender",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Open tenders"}).waitFor({timeout:25000});
 assert.ok(page.url().includes("/app/tenders?q=road+construction"),page.url());
 await page.goto(base+"/app/search?q=Lodha+project&category=property",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Properties"}).waitFor({timeout:25000});
 assert.ok(page.url().includes("/app/property?q=Lodha+project"),page.url());
 await page.goto(base+"/app/search?q=cricket+stadium+tickets&category=ticket",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Matchday & Events",exact:true}).waitFor({timeout:25000});
 assert.ok(page.url().includes("/app/services/tickets?q=cricket+stadium+tickets"),page.url());
 assert.ok(await page.getByRole("heading",{name:"Discover event sources",exact:true}).isVisible());
 assert.equal(await page.getByRole("searchbox",{name:"Event, artist, team, city or venue"}).inputValue(),"cricket stadium tickets");
 await page.goto(base+"/app/property?city=Thane",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("button",{name:"Refine filters",exact:true}).click();
 assert.equal(await page.getByRole("textbox",{name:"City",exact:true}).inputValue(),"Thane");
 await page.keyboard.press("Escape");
 await page.getByRole("link",{name:"List a property",exact:true}).click();
 const listingWebsite=page.getByRole("link",{name:"Start a property submission on GTH PRO website"});
 assert.equal(await listingWebsite.getAttribute("href"),"/real-estate/post-property");
 await page.goto(base+"/app/tenders?country=IN&closing=7",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("button",{name:"Refine filters",exact:true}).click();
 assert.equal(await page.getByRole("combobox",{name:"Country",exact:true}).inputValue(),"IN");
 assert.equal(await page.getByRole("combobox",{name:"Closing within"}).inputValue(),"7");
 await page.keyboard.press("Escape");
 await page.getByRole("link",{name:"Request a tender quote",exact:true}).click();
 await page.getByRole("heading",{name:"Request a service quote"}).waitFor();
 assert.equal(new URL(page.url()).pathname,"/app/tenders/quote");
 await page.goto(base+"/app/explore",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Find the next opportunity. Anywhere."}).waitFor({timeout:25000});
 const search=page.getByRole("searchbox",{name:"Search global destinations, property, tenders and event tickets"});
 await search.fill("Goa");
 await page.getByRole("button",{name:"Search",exact:true}).click();
 await page.getByRole("heading",{name:"Results for “Goa”"}).waitFor({timeout:60000});
 await page.getByRole("heading",{name:"Destination guides"}).waitFor();
 await page.screenshot({path:folder+"unified-goa-results.png",fullPage:true});
 const save=page.getByRole("button",{name:"Save Goa to Research Desk"});
 await save.click();
 const unsave=page.getByRole("button",{name:"Remove Goa from Research Desk"});
 await unsave.waitFor({state:"visible",timeout:10000});
 assert.equal(await unsave.getAttribute("aria-pressed"),"true");
 await page.getByRole("navigation",{name:"Connected GTH PRO services",exact:true}).getByRole("link",{name:"Research Desk",exact:true}).click();
 await page.getByRole("heading",{name:"Everything you saved. One place."}).waitFor();
 await page.getByRole("link",{name:/Goa/}).waitFor();
 assert.ok((await page.locator("main").innerText()).includes("1 of 24 saved"));
 await page.screenshot({path:folder+"research-desk-saved.png",fullPage:true});
 await page.getByRole("link",{name:/Goa/}).click();
 await page.getByRole("heading",{name:"Goa"}).waitFor();
 assert.ok(await page.getByRole("button",{name:"Remove Goa from Research Desk"}).isVisible());
 await page.getByRole("link",{name:"My Research Desk",exact:true}).click();
 await page.getByRole("button",{name:"Remove Goa"}).click();
 await page.getByText("0 of 24 saved",{exact:true}).waitFor({state:"visible",timeout:10000});
 await page.goto(base+"/app/services/transfers",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Airport transfers"}).waitFor();
 const external=page.getByRole("link",{name:/Continue to airport transfers on GTH PRO website/});
 assert.equal(await external.getAttribute("target"),"_blank");
 assert.equal(await external.getAttribute("href"),"/transfers");
 await ctx.close();
 console.log("PASS: app search routes to Nuitee booking/tenders/property/tickets, four Android widths, federated Goa search, save/revisit/delete and safe handoff");
}catch(error){let index=0;for(const context of browser.contexts())for(const page of context.pages())await page.screenshot({path:folder+"failure-"+(index++)+".png",fullPage:true}).catch(()=>{});throw error;}finally{await browser.close();}
