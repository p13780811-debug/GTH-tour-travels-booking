import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const origin="https://www.gthproglobal.com",out="/tmp/gth-task08-live";
mkdirSync(out,{recursive:true});
const report={origin,checkedAt:new Date().toISOString(),pages:[],failures:[]};
const fail=(message)=>report.failures.push(message);
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
function identity(src){
 if(!src)return "";
 let u=new URL(src,origin);
 if(u.pathname==="/_next/image"&&u.searchParams.has("url"))u=new URL(u.searchParams.get("url"),origin);
 if(u.hostname==="upload.wikimedia.org"){
  const parts=u.pathname.split("/");
  return decodeURIComponent(parts.includes("thumb")?parts.at(-2):parts.at(-1)).toLowerCase();
 }
 return u.origin+decodeURIComponent(u.pathname);
}
try{
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},locale:"en-IN",colorScheme:"light"});
  await ctx.route("**/*",route=>{
   const req=route.request(),u=new URL(req.url());
   return req.method()==="GET"&&(u.origin===origin||req.resourceType()==="image")?route.continue():route.abort();
  });
  for(const path of ["/destinations","/guides"]){
   const page=await ctx.newPage();
   const entry={path,width,cards:[]};report.pages.push(entry);
   try{
    const res=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
    assert.ok(res?.ok(),"HTTP "+res?.status());
    assert.equal(new URL(page.url()).pathname,path);
    assert.equal(new URL(page.url()).search,"");
    const selector=path==="/destinations"?"#discover article":"main article";
    await page.locator(selector).first().waitFor({timeout:20000});
    if(path==="/destinations"){
     const sort=await page.locator('#discover select[name="sort"]').first().inputValue();
     entry.sort=sort;
     const status=await page.locator("#discover").innerText();
     if(sort!=="name"||!/Page 1 of/i.test(status)||/temporarily unavailable/i.test(status))fail(path+" "+width+" directory not verified on default page 1");
     if(/Photo unavailable/i.test(await page.locator("main").innerText()))fail(path+" "+width+" Photo unavailable on rendered page");
    }
    // Force lazy images to load without changing route, sort or content.
    entry.cards=await page.locator(selector).evaluateAll(async cards=>{
     const imgs=cards.flatMap(c=>[...c.querySelectorAll("img")]);
     for(const img of imgs)img.loading="eager";
     await Promise.race([Promise.allSettled(imgs.map(i=>i.decode())),new Promise(r=>setTimeout(r,18000))]);
     return cards.map(c=>({title:c.querySelector("h4,h3,h2")?.textContent?.trim()||"",href:c.querySelector('a[href^="/guides/"],a[href^="/destinations/"]')?.getAttribute("href")||"",missing:/Photo unavailable|Rights-approved photo pending/i.test(c.innerText),images:[...c.querySelectorAll("img")].map(i=>({src:i.currentSrc||i.src,alt:i.alt,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight})),source:c.querySelector('a[href*="commons.wikimedia.org/wiki/File:"]')?.href||""}));
    });
    if(path==="/destinations"){
     if(entry.cards.length!==18)fail(path+" "+width+" expected 18 real directory cards, got "+entry.cards.length);
     for(const card of entry.cards)if(card.missing||!card.images.some(i=>i.loaded))fail(path+" "+width+" missing/broken "+card.title);
    }else{
     const targets=["Brisbane","London","Barcelona","Segovia"],chosen=new Map();
     for(const city of targets){
      const cards=entry.cards.filter(c=>c.title.toLowerCase()===city.toLowerCase());
      if(cards.length!==1){fail(path+" "+width+" target card not uniquely present: "+city);continue;}
      const c=cards[0],img=c.images[0];
      if(!img?.loaded||c.missing){fail(path+" "+width+" missing/broken "+city);continue;}
      const key=identity(img.src),descriptor=decodeURIComponent([key,img.alt,c.source].join(" ")).toLowerCase();
      chosen.set(city,key);
      if(!descriptor.includes(city.toLowerCase()))fail(path+" "+width+" photo identity requires review: "+city+" "+key);
      if(city==="Brisbane"&&/london|big.ben|westminster/.test(descriptor))fail(path+" "+width+" Brisbane has London identity");
      if(city==="Segovia"&&/barcelona|sagrada.familia/.test(descriptor))fail(path+" "+width+" Segovia has Barcelona identity");
      const card=page.locator(selector).filter({has:page.getByRole("heading",{name:city,exact:true})});
      await card.screenshot({path:out+"/"+width+"-"+city.toLowerCase()+".png",timeout:10000}).catch(()=>fail("screenshot missing "+city+" "+width));
     }
     if(chosen.get("Brisbane")&&chosen.get("Brisbane")===chosen.get("London"))fail(path+" duplicate London/Brisbane");
     if(chosen.get("Segovia")&&chosen.get("Segovia")===chosen.get("Barcelona"))fail(path+" duplicate Barcelona/Segovia");
     const used=new Map();
     for(const c of entry.cards)for(const i of c.images.filter(i=>i.loaded)){
      const k=identity(i.src);if(!k)continue;
      if(used.has(k)&&used.get(k)!==c.title)fail(path+" "+width+" repeated photo "+used.get(k)+" / "+c.title+" "+k);
      else used.set(k,c.title);
     }
    }
    await page.screenshot({path:out+"/"+width+"-"+path.slice(1)+".png",fullPage:true,timeout:20000}).catch(()=>fail("page screenshot unavailable "+path+" "+width));
   }catch(e){fail(path+" "+width+" "+String(e).slice(0,300));}
   finally{await page.close();}
  }
  await ctx.close();
 }
}finally{await browser.close();writeFileSync(out+"/evidence.json",JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
assert.equal(report.failures.length,0,"TASK08 live media acceptance failed; inspect evidence.json");
