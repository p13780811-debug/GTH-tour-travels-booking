import assert from "node:assert/strict";

// Reused by existing mobile journeys. Fixtures only: never submit to the live DB.
export async function checkEstateIntake(page,base,{voice=false}={}){
 const landed=await page.goto(base+"/real-estate",{waitUntil:"domcontentloaded",timeout:60000});
 assert.equal(landed.status(),200);
 await page.getByRole("heading",{name:"Submit your property for review",level:1}).waitFor();
 const official=page.getByRole("link",{name:"Search on official MahaRERA"});
 assert.equal(await official.getAttribute("href"),"https://maharera.maharashtra.gov.in/projects-search-result");
 const dims=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
 assert.ok(dims.scroll<=dims.width+3,"Estate intake page must not overflow horizontally");
 for(const path of ["/real-estate/registry","/real-estate/broker-catalog","/api/real-estate/registry-preview","/api/upload"]){
  const blocked=await page.request.get(base+path);
  assert.equal(blocked.status(),404,path);
  assert.match(blocked.headers()["cache-control"]||"",/no-store/,path);
 }
 if(voice) await page.addInitScript(()=>{
  window.SpeechRecognition=class {
   start(){this.onresult?.({results:[[{transcript:"2 BHK flat for sale in Palava, Dombivli, 950 sqft carpet, 85 lakh, ready to move, 2 bathrooms."}]]});this.onend?.();}
   stop(){this.onend?.();}
   abort(){this.onend?.();}
  };
 });
 const intake=await page.goto(base+"/real-estate/post-property",{waitUntil:"domcontentloaded",timeout:60000});
 assert.equal(intake.status(),200);
 assert.match(intake.headers()["permissions-policy"]||"",/microphone=\(self\)/);
 await page.getByRole("heading",{name:"Bulk Upload Your Property Inventory"}).waitFor();
 await page.getByRole("button",{name:"Submit for review",exact:true}).waitFor();
 assert.equal(await page.locator('input[type="file"][accept*="image/"]').count(),0);
 assert.ok(await page.getByRole("link",{name:"private project claim"}).isVisible());
 if(voice){
  const typed=page.locator("#listing-short-description");
  await page.waitForLoadState("networkidle",{timeout:30000}).catch(()=>{});
  await page.getByRole("button",{name:"Start voice typing"}).click();
  assert.match(await typed.inputValue(),/Palava/);
  await page.getByRole("button",{name:"Prepare listing draft"}).click();
  await page.getByRole("heading",{name:"Draft suggestions — verify before applying"}).waitFor();
  await page.getByRole("button",{name:"Apply suggestions to form"}).click();
  assert.match(await page.locator("#listing-description").inputValue(),/Palava|Dombivli/i);
 }
}
