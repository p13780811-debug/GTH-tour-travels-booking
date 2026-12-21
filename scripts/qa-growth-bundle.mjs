import assert from "node:assert/strict";
import {chromium} from "playwright";
import {checkEstateIntake} from "./qa-estate-intake.mjs";
import {mkdir,readFile} from "node:fs/promises";

const base="http://127.0.0.1:3000";
const folder="/tmp/gth-app-journey-qa/";
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 const page=await context.newPage();
 const clientErrors=[];
 page.on("pageerror",error=>clientErrors.push(error.message));
 await checkEstateIntake(page,base,{voice:true});
 await page.screenshot({path:folder+"estate-intake-390.png",fullPage:true});

 // Read-only accommodation records are deterministic Playwright fixtures.
 // Nuitee supplier widget, Supabase DB and production APIs are never invoked.
 await page.route("**/api/hotels?*",async route=>{
  const items=[1,2].map(n=>({id:"osm:node-"+n,name:"Example Hotel "+n,city:"Mumbai",country:"IN",
   category:"hotel",source:"OpenStreetMap",image:"/placeholder.jpg",stars:null,affiliate_link:null,booking_ready:false}));
  await route.fulfill({status:200,contentType:"application/json",headers:{"X-GTH-Total":"2","X-GTH-Has-More":"false"},body:JSON.stringify(items)});
 });
 await page.goto(base+"/hotels/results?city=Mumbai",{waitUntil:"domcontentloaded",timeout:60000});
 await page.getByRole("heading",{name:"Example Hotel 1"}).waitFor({timeout:25000});
 await page.getByRole("heading",{name:"Example Hotel 2"}).waitFor();
 const checkboxes=page.getByRole("checkbox",{name:"Compare"});
 assert.equal(await checkboxes.count(),2);
 await checkboxes.nth(0).check();
 await checkboxes.nth(1).check();
 const pdfPending=page.waitForEvent("download",{timeout:20000});
 await page.getByRole("button",{name:"Download comparison PDF"}).click();
 const pdf=await pdfPending;
 assert.match(pdf.suggestedFilename(),/\.pdf$/);
 const pdfBytes=await readFile(await pdf.path());
 assert.equal(pdfBytes.subarray(0,8).toString("ascii"),"%PDF-1.4");
 assert.ok(pdfBytes.includes(Buffer.from("/Subtype /Link")),"First-party PDF link annotations missing");
 assert.ok(pdfBytes.length>2000,"PDF appears empty");
 // WhatsApp is only opened from a direct click; we intercept it, never send.
 await page.evaluate(()=>{window.__gthShareUrl="";window.open=(url)=>{window.__gthShareUrl=String(url);return null;};});
 await page.getByRole("button",{name:"Share on WhatsApp"}).first().click();
 const wa=await page.evaluate(()=>window.__gthShareUrl);
 assert.ok(wa.startsWith("https://wa.me/?text="));
 const preview=new URL(wa).searchParams.get("text")||"";
 assert.match(preview,/GTH PRO.*Hotel source guide/);
 assert.match(preview,/http:\/\/127\.0\.0\.1:3000\/hotels\/stay/);
 await page.screenshot({path:folder+"hotel-compare-share-390.png",fullPage:true});
 await context.close();
 console.log("PASS: real Android-sized intake, simulated voice and private sales boundary, one-click PDF, first-party WhatsApp intent; no DB writes, or supplier calls.");
}finally{await browser.close();}
