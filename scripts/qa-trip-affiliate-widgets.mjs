import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
const base="http://127.0.0.1:3000",folder="/tmp/gth-app-journey-qa";
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const width of [390,1440])for(const theme of ["day","night"]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(mode=>localStorage.setItem("theme-mode",mode),theme);
  await page.route("https://www.trip.com/partners/ad/**",route=>{
   requests.push(route.request().url());
   return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Trip.com fixture</title><p>Supplier embed fixture — no live offer or booking</p>"});
  });
  await page.goto(base+"/",{waitUntil:"domcontentloaded",timeout:60000});
  assert.equal(await page.locator("[data-trip-affiliate]").count(),0,"Public flagship must not contain app affiliate widgets");
  assert.equal(await page.locator("#pillars").count(),1);
  for(const flightPath of ["/flights","/app/flights"]){
   await page.goto(base+flightPath,{waitUntil:"domcontentloaded",timeout:60000});
   assert.equal(await page.locator('form[action="/go/transport/search"]').count(),1,"one primary flight form");
   assert.equal(await page.locator("#tpwl-search").count(),0,"alternative widget not mounted");
   await page.goto(base+flightPath+"?engine=alternative",{waitUntil:"domcontentloaded",timeout:60000});
   assert.equal(await page.locator('form[action="/go/transport/search"]').count(),0,"primary hidden in alternative mode");
   assert.equal(await page.locator("#tpwl-search").count(),1,"one alternative widget");
  }
  for(const path of ["/app","/travel/deals"]){
   await page.goto(base+path,{waitUntil:"domcontentloaded",timeout:60000});
   const widget=page.locator("[data-trip-affiliate]");
   await widget.scrollIntoViewIfNeeded({timeout:30000});
   const iframe=widget.locator("iframe");
   await iframe.waitFor({timeout:30000});
   assert.equal(await iframe.count(),1);
   const rect=await iframe.boundingBox();
   assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width+1,"iframe must fit");
   const source=new URL(await iframe.getAttribute("src"));
   assert.equal(source.origin,"https://www.trip.com");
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
