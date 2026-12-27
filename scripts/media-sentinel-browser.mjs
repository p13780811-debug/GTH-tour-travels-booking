import {chromium} from "playwright";
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const origin=process.env.GTH_QA_BASE||"http://127.0.0.1:3000",out="/tmp/gth-media-audit";
mkdirSync(out,{recursive:true});
const aliases={...JSON.parse(readFileSync("src/lib/media/local-asset-index.json","utf8")),...JSON.parse(readFileSync("src/lib/media/app-asset-index.json","utf8"))};
for(const a of JSON.parse(readFileSync("src/lib/media/transport-assets.json","utf8")).assets)aliases["/images/transport/"+a.file]=a.sha256;
const paths=["/","/app","/travel","/transport","/train","/bus","/ferry","/cars","/transfers","/cruises","/flights","/hotels","/tours","/destinations","/stadiums","/real-estate","/tender"];
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:["--no-sandbox"]});
const scenarios=[],failures=[];
try{
 const {checkForecasts}=await import("./qa-sports-forecast.mjs");
 await checkForecasts(browser,origin,out);
 for(const width of [390,1440])for(const theme of ["day","night"]){
  const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme==="night"?"dark":"light"});
  await context.addInitScript(mode=>localStorage.setItem("theme-mode",mode),theme);
  // Do not call third-party APIs from QA. Images can load from existing public
  // photo URLs; external scripts, frames and booking actions remain isolated.
  await context.route("**/*",r=>{const u=new URL(r.request().url());return u.origin===origin||r.request().resourceType()==="image"?r.continue():r.abort();});
  for(const path of paths){
   const page=await context.newPage();
   const row={path,width,theme,images:0,broken:[],duplicates:[],clipped:[]};
   try{
    const res=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
    assert.ok(res&&res.ok(),"HTTP response");
    await page.waitForTimeout(600);
    const imgs=await page.evaluate(async()=>{
     const visible=el=>{const rect=el.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return false;for(let n=el;n;n=n.parentElement){const s=getComputedStyle(n);if(s.display==="none"||s.visibility==="hidden"||s.opacity==="0"||n.hidden)return false;}return true;};
     // Force lazy images to be evaluated even below the initial viewport.
     const elements=[...document.images].filter(visible);for(const el of elements)el.loading="eager";
     await Promise.race([Promise.allSettled(elements.map(el=>el.decode())),new Promise(r=>setTimeout(r,15000))]);
     const entries=elements.filter(visible).map(el=>({src:el.currentSrc||el.src,broken:!el.complete||el.naturalWidth===0,alt:el.alt}));
     for(const el of document.querySelectorAll("body *"))if(visible(el)){const bg=getComputedStyle(el).backgroundImage;for(const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g))entries.push({src:m[1],broken:false,background:true,alt:"CSS background"});}
     return entries;
    });
    const used=new Map();
    for(const item of imgs){
     if(!item.src||item.src.startsWith("data:")||item.src.startsWith("blob:"))continue;
     let u=new URL(item.src,origin);if(u.pathname==="/_next/image"&&u.searchParams.has("url"))u=new URL(u.searchParams.get("url"),origin);
     const key=u.origin===origin?aliases[u.pathname]||u.pathname:u.href;
     row.images++;
     if(item.broken)row.broken.push({url:u.pathname,host:u.host});
     if(used.has(key))row.duplicates.push({url:u.pathname,first:used.get(key),second:item.alt});
     else used.set(key,item.alt);
    }
    row.clipped=await page.evaluate(()=>{
     const bad=[];
     // Horizontal overflow of the document and of a rendered media card is
     // distinct from deliberately scrolling rails and object-fit photo crops.
     if(document.documentElement.scrollWidth>innerWidth+2)bad.push({kind:"page-overflow",width:document.documentElement.scrollWidth});
     for(const card of document.querySelectorAll("main article,main a.rounded-2xl")){
      const r=card.getBoundingClientRect();if(r.width<1||r.height<1||!card.querySelector("img"))continue;
      if(getComputedStyle(card).visibility==="hidden")continue;
      if(card.scrollWidth>card.clientWidth+3&&getComputedStyle(card).overflowX!=="auto"&&getComputedStyle(card).overflowX!=="scroll")bad.push({kind:"card-overflow",title:(card.textContent||"").trim().slice(0,100),width:card.scrollWidth,available:card.clientWidth});
     }return bad;
    });
    if(row.broken.length||row.duplicates.length||row.clipped.length){failures.push(row);await page.screenshot({path:out+"/"+(path.slice(1).replaceAll("/","-")||"home")+"-"+width+"-"+theme+".png",fullPage:true}).catch(()=>{});}
   }catch(e){row.error=String(e);failures.push(row);}
   scenarios.push(row);await page.close();
  }
  await context.close();
 }
 const {checkBusiness}=await import("./qa-business-desks.mjs");
 await checkBusiness(browser,origin,out);
}finally{await browser.close();writeFileSync(out+"/browser.json",JSON.stringify({scenarios,failures},null,2));}
console.log(JSON.stringify({scenarios:scenarios.length,failures:failures.length},null,2));
assert.equal(failures.length,0,"Broken, duplicated or horizontally clipped rendered media detected; inspect browser.json");
