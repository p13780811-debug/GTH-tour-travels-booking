import assert from "node:assert/strict";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
const base=new URL(process.env.GTH_QA_BASE||"http://127.0.0.1:3000");
const fixtures=[
 {id:"lp655d4960",checkin:"2027-01-15",checkout:"2027-01-18",expected:"https://gryfino.rentumi.pl/rezerwacje/?przyjazd=2027-01-15&wyjazd=2027-01-18&osoby=2&utm_source=gthproglobal&utm_medium=referral&gth_ref=GTH-DEMO-GRY-001"},
 {id:"lp242d15",checkin:"2027-01-20",checkout:"2027-01-22",expected:"https://swinoujscie.rentumi.pl/rezerwacja/?przyjazd=2027-01-20&wyjazd=2027-01-22&osoby=2&utm_source=gthproglobal&utm_medium=referral&gth_ref=GTH-DEMO-SWI-001"},
];
const browser=await chromium.launch({headless:true,...((process.env.GTH_CHROME_PATH||process.env.GTH_CHROMIUM_PATH)?{executablePath:process.env.GTH_CHROME_PATH||process.env.GTH_CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},...(process.env.GTH_QA_STORAGE_STATE?{storageState:process.env.GTH_QA_STORAGE_STATE}:{})});
  const supplierRequests=[];
  await context.route("**/*",route=>{
   const u=new URL(route.request().url());
   if(u.origin===base.origin)return route.continue();
   if(fixtures.some(f=>f.expected===u.toString()))return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Direct booking QA fixture</title><p>No reservation created.</p>"});
   if(/liteapi|nuitee|hotel\.gthproglobal/i.test(u.hostname))supplierRequests.push(u.hostname);
   return route.abort();
  });
  const page=await context.newPage();
  const market=await page.goto(new URL("/hotels/direct",base).href,{waitUntil:"domcontentloaded"});
  assert.equal(market?.status(),200);
  for(const f of fixtures)assert.equal(await page.locator('a[href="/hotels/direct/'+f.id+'"]').count(),1);
  const admin=await context.request.get(new URL("/admin/hotels",base).href,{maxRedirects:0});
  assert.equal(admin.status(),200);
  for(const f of fixtures)for(const path of ["/hotels/direct/"+f.id,"/hotels/"+f.id+"?directPreview=1"]){
   const response=await page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded"});assert.equal(response?.status(),200);
   const direct=page.getByRole("link",{name:"Book Direct with Property",exact:true});
   await direct.waitFor({state:"visible"});
   await page.getByLabel("Check-in",{exact:true}).fill(f.checkin);
   await page.getByLabel("Check-out",{exact:true}).fill(f.checkout);
   await page.getByLabel("Adults",{exact:true}).fill("2");
   await page.getByLabel("Children",{exact:true}).fill("0");
   await Promise.all([page.waitForURL(u=>u.searchParams.get("checkin")===f.checkin),page.getByRole("button",{name:"Apply selected dates and guests"}).click()]);
   await direct.waitFor({state:"visible"});assert.equal(await direct.getAttribute("href"),f.expected);
   if(path.includes("directPreview=1"))assert.equal(new URL(page.url()).searchParams.get("directPreview"),"1");
   assert.equal(await page.getByRole("link",{name:"See rooms & availability"}).count(),1);
   const [popup]=await Promise.all([page.waitForEvent("popup"),direct.click()]);
   // The popup event may arrive before its first navigation commits.
   await popup.waitForURL(f.expected,{waitUntil:"domcontentloaded"});
   assert.equal(popup.url(),f.expected);
   assert.equal(await popup.title(),"Direct booking QA fixture");await popup.close();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   console.log("PASS",width,path,"direct CTA visible/clickable, exact URL, no supplier inventory or live reservation");
  }
  for(const f of fixtures){
   const response=await context.request.get(new URL("/hotels/"+f.id,base).href,{maxRedirects:0});
   assert.equal(response.status(),307);assert.equal(new URL(response.headers().location).pathname,"/hotels/"+f.id);
  }
  await page.goto(new URL("/hotels/direct/lp00000",base).href,{waitUntil:"domcontentloaded"});
  assert.equal(await page.getByRole("link",{name:"Book Direct with Property",exact:true}).count(),0);
  assert.deepEqual(supplierRequests,[]);
  await context.close();
 }
}finally{await browser.close();}
