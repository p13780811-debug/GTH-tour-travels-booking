// Incognito public white-label verification. No login, booking or artificial affiliate clicks.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true});
const date=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
let failed=0;
try{
 for(const item of [{city:"London",country:"GB",currency:"INR"},{city:"Mumbai",country:"IN",currency:"GBP"}]){
  const context=await browser.newContext({locale:"en-IN",viewport:{width:390,height:844}});
  let stage="initial";
  try{
   const start=date(7),end=date(9);
   const p=new URLSearchParams({mode:"hotels",city:item.city,country:item.country,start,end,people:"2",currency:item.currency,surface:"app"});
   stage="gth-redirect";
   const response=await context.request.get("http://127.0.0.1:3000/go/marketplace?"+p,{maxRedirects:0,timeout:30000});
   assert.equal(response.status(),303);
   stage="handoff-contract";
   const target=new URL(response.headers().location);
   assert.equal(target.origin,"https://hotel.gthproglobal.com");assert.equal(target.pathname,"/hotels");
   assert.equal(target.searchParams.get("currency"),item.currency);assert.equal(target.searchParams.get("checkin"),start);assert.equal(target.searchParams.get("checkout"),end);
   assert.equal(JSON.parse(Buffer.from(target.searchParams.get("occupancies"),"base64").toString("utf8"))[0].adults,2);
   stage="supplier-navigation";
   const page=await context.newPage();
   const r=await page.goto(target.href,{waitUntil:"domcontentloaded",timeout:60000});
   assert.ok(r?.ok());assert.equal(new URL(page.url()).origin,target.origin);
   stage="visible-destination";
   await page.getByText(new RegExp(item.city,"i")).first().waitFor({state:"visible",timeout:45000});
   stage="visible-currency";
   await page.getByText(new RegExp(item.currency==="INR"?"INR|₹":"GBP|£","i")).first().waitFor({state:"visible",timeout:20000});
   stage="visible-dates";
   const values=await page.locator("input").evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>n.value));
   assert.ok(values.includes(start)&&values.includes(end),"Dates not independently verified");
   console.log("VERIFIED",item.city,item.currency);
  }catch{failed++;console.log("UNVERIFIED_OR_FAILED",item.city,item.currency,stage);}
  finally{await context.close();}
 }
}finally{await browser.close();}
if(failed)process.exitCode=1;
