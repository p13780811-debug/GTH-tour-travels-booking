import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const origin="https://www.gthproglobal.com",out="/tmp/gth-task08-live";
export const featuredPlaces=new Map([
 ["London",["london","GB","United Kingdom"]],["Tokyo",["tokyo","JP","Japan"]],["New York",["new-york-city","US","United States"]],
 ["Paris",["paris","FR","France"]],["Dubai",["dubai","AE","United Arab Emirates"]],["Singapore",["singapore","SG","Singapore"]],
 ["Mumbai",["mumbai","IN","India"]],["Bali",["bali","ID","Indonesia"]],["Maldives",["maldives","MV","Maldives"]],
 ["Kolkata",["kolkata","IN","India"]],["Goa",["goa","IN","India"]],
]);
const guidePlaces=new Map([
 ["Brisbane",["brisbane-au","AU","Australia"]],["London",["london-gb","GB","United Kingdom"]],
 ["Barcelona",["barcelona-es","ES","Spain"]],["Segovia",["segovia-es","ES","Spain"]],
]);
const countryNames=new Intl.DisplayNames(["en"],{type:"region"});
// Exact alternate display names for the same ISO identity, not cross-country fallbacks.
const countryAliases={PS:["Palestine","Palestine, State of","Palestinian Territory","Palestinian Territories"],SY:["Syria","Syrian Arab Republic"],US:["United States of America","USA"],GB:["UK","Great Britain"]};
const azHref="/destinations?sort=name#discover";
const textKey=value=>(value??"").normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();

function urlOf(value){
 try{
  if(!value)return null;
  const url=new URL(value,origin);
  return url.protocol==="https:"&&!url.username&&!url.password&&!url.port?url:null;
 }catch{return null;}
}

function fileOriginal(value){
 try{
  const u=urlOf(value);
  if(!u)return "";
  if(u.hostname==="www.pexels.com"){
   const id=/^\/photo\/(?:[^/]+-)?(\d+)\/?$/.exec(u.pathname)?.[1];
   if(id)return "pexels:"+id;
  }
  if(u.hostname==="images.pexels.com"){
   const id=/^\/photos\/(\d+)\//.exec(u.pathname)?.[1];
   if(id)return "pexels:"+id;
  }
  let filename="";
  if(u.hostname==="commons.wikimedia.org"){
   const path=decodeURIComponent(u.pathname);
   if(path.startsWith("/wiki/File:"))filename=path.slice(11);
  }
  if(["upload.wikimedia.org","thumb.wikimedia.org"].includes(u.hostname)){
   const pieces=decodeURIComponent(u.pathname).split("/");
   if(pieces[1]==="wikipedia"&&pieces[2]==="commons")filename=pieces[3]==="thumb"?pieces.at(-2):pieces.at(-1);
  }
  return filename&&!filename.includes("/")?"commons:"+textKey(filename.replace(/_/g," ")):"";
 }catch{return "";}
}

function assetUrl(value){
 let u=urlOf(value);
 for(let i=0;i<3&&u?.origin===origin&&u.pathname==="/_next/image";i++)u=urlOf(u.searchParams.get("url"));
 return u;
}

export function originalKeys(img,byPath){
 if(!img?.src)return [];
 const u=assetUrl(img.src);if(!u)return [];
 try{
  const path=decodeURIComponent(u.pathname),local=u.origin===origin?byPath.get(path):null;
  const source=fileOriginal(img.source)||fileOriginal(local?.sourcePage)||fileOriginal(u.href);
  return [...new Set([source,local?.sha256&&"sha256:"+local.sha256,source&&fileOriginal(u.href),u.origin+path].filter(Boolean))];
 }catch{return [];}
}

export function reviewedAssets(directory,locations){
 const rows=[
  ...directory.map(p=>({...p,path:"/images/destinations/"+p.file,country:p.countryCode})),
  ...locations.filter(p=>p.entity?.kind==="city").map(p=>({...p,slug:p.entity.slug,city:p.entity.city,country:p.entity.country})),
 ];
 return new Map(rows.filter(p=>p.reviewStatus==="approved"&&/^[A-Z]{2}$/.test(p.country)&&/^\/images\/(?:destinations|locations)\/.+\.webp$/.test(p.path)&&
  /^[a-f0-9]{64}$/.test(p.sha256)&&p.width===960&&p.height===540&&p.author&&p.subject&&p.sourcePage&&p.licenseUrl)
  .map(p=>[p.path,p]));
}

function matchesPhoto(card,byPath,{slug,country,countryName,exactAlt=false,dedicatedPath}={}){
 const img=card.images[0],u=assetUrl(img?.src),p=u?.origin===origin?byPath.get(u.pathname):null;
 const href=urlOf(card.href),hrefSlug=href?.pathname.split("/").at(-1),recorded=href?.searchParams.get("country");
 const names=countryName?[countryName]:p?[countryNames.of(p.country),...(countryAliases[p.country]??[])]:[];
 const exactRoute=href?.origin===origin&&(dedicatedPath
  ? href.pathname===dedicatedPath&&!href.search&&!href.hash
  : href.pathname.startsWith("/destinations/")&&hrefSlug===(slug??p?.slug)&&
    recorded&&names.some(n=>textKey(n)===textKey(recorded)));
 return !!(card.images.length===1&&!card.missing&&img.loaded&&img.width>=640&&img.height>=350&&img.alt&&p&&
  exactRoute&&
  textKey(p.city)===textKey(card.title)&&(!country||p.country===country)&&
  (!exactAlt||textKey(img.alt)===textKey(p.subject))&&
  urlOf(card.source)?.href===urlOf(p.sourcePage)?.href&&urlOf(card.license)?.href===urlOf(p.licenseUrl)?.href);
}

export function duplicatePhotos(images,byPath){
 const seen=new Map(),failures=[];
 for(const img of images){
  const keys=originalKeys(img,byPath);
  if(!keys.length){failures.push("Unrecognized photo identity: "+img.title+" "+img.src);continue;}
  const duplicate=keys.find(k=>seen.has(k));
  if(duplicate)failures.push("Repeated original: "+seen.get(duplicate)+" / "+img.title+" ("+duplicate+")");
  for(const key of keys)if(!seen.has(key))seen.set(key,img.title);
 }
 return failures;
}

export function inspectFeatured(cards,byPath){
 const failures=[];
 if(cards.length!==featuredPlaces.size)failures.push("Expected "+featuredPlaces.size+" featured destination cards, got "+cards.length);
 for(const [title,[slug,country,countryName]] of featuredPlaces){
  const rows=cards.filter(c=>c.title===title);
  const dedicatedPath=slug==="maldives"&&country==="MV"?"/maldives-elite-escape":undefined;
  if(rows.length!==1||!matchesPhoto(rows[0],byPath,{slug,country,countryName,exactAlt:true,dedicatedPath}))
   failures.push("Featured photo not exactly reviewed: "+title);
 }
 return failures;
}

export function inspectDirectory(cards,byPath){
 const failures=[],identities=new Set();
 let visualCards=0,plainRows=0;
 if(cards.length!==18)failures.push("Expected 18 directory records on explicit A–Z page one, got "+cards.length);
 for(const card of cards){
  const href=urlOf(card.href);
  if(!card.title||!href||href.origin!==origin||!/^\/destinations\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(href.pathname)||
    identities.has(href.pathname+":"+textKey(href.searchParams.get("country"))))
   failures.push("Missing or repeated directory identity: "+card.title);
  if(href)identities.add(href.pathname+":"+textKey(href.searchParams.get("country")));
  if(card.images.length){
   visualCards++;
   if(!matchesPhoto(card,byPath))failures.push("Directory visual lacks an exact, loaded, reviewed photo: "+card.title);
  }else{
   plainRows++;
   if(card.missing||card.visualFrame||card.source||card.license)failures.push("Text-only directory row contains a faux photo presentation: "+card.title);
  }
 }
 if(!visualCards)failures.push("Page one did not exercise any reviewed visual cards");
 return {failures,coverage:{pageRecords:cards.length,visualCards,plainRows,fullPhotoCoverage:cards.length===18&&visualCards===18&&failures.length===0}};
}

export function inspectGuides(cards,byPath){
 const failures=cards.flatMap(c=>c.images.filter(i=>!i.loaded).map(()=> "Broken Guide photo: "+c.title));
 for(const [title,[slug,country,countryName]] of guidePlaces){
  const rows=cards.filter(c=>textKey(c.title)===textKey(title));
  if(rows.length!==1){failures.push("Guide target card not uniquely present: "+title);continue;}
  const row=rows[0],img=row.images[0];
  if(!matchesPhoto(row,byPath,{slug,country,countryName,exactAlt:true}))failures.push("Guide photo not exactly reviewed: "+title);
  const descriptor=textKey([...(originalKeys(img,byPath)),img?.alt,row.source].join(" "));
  if(!descriptor.includes(textKey(title)))failures.push("Guide photo descriptor requires independent review: "+title);
  if(title==="Brisbane"&&/london|big.ben|westminster/.test(descriptor))failures.push("Brisbane has London identity");
  if(title==="Segovia"&&/barcelona|sagrada.familia/.test(descriptor))failures.push("Segovia has Barcelona identity");
 }
 return failures;
}

async function capture(page,selector){
 return page.evaluate(async selector=>{
  const main=document.querySelector("main");
  const all=[...main.querySelectorAll("img")];
  for(const img of all)img.loading="eager";
  await Promise.race([Promise.allSettled(all.map(i=>i.decode())),new Promise(r=>setTimeout(r,18000))]);
  const heading=c=>c?.querySelector("h4,h3,h2")?.textContent?.trim()||"";
  const credited=c=>c?.dataset.photoSource ? [...document.querySelectorAll("details[data-photo-credits] [data-credit-source]")].find(entry=>entry.dataset.creditSource===c.dataset.photoSource) : c;
  const source=c=>credited(c)?.querySelector('a[href*="commons.wikimedia.org/wiki/File:"],a[href^="https://www.pexels.com/photo/"],a[href^="https://pixabay.com/photos/"]')?.href||"";
  const license=c=>credited(c)?.querySelector('a[href^="https://creativecommons.org/"],a[href="https://www.pexels.com/license/"],a[href^="https://pixabay.com/service/license-summary/"]')?.href||"";
  const imgData=(i,c)=>({src:i.currentSrc||i.src,alt:i.alt,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight,source:source(c),title:heading(c)||i.alt||"untitled"});
  return {cards:[...document.querySelectorAll(selector)].map(c=>{
   const href=c.querySelector('a[href^="/guides/"],a[href^="/destinations/"],a[href="/maldives-elite-escape"]')?.getAttribute("href")||"";
   return {title:heading(c),href,missing:/photo unavailable|rights-approved photo pending|illustrative visual/i.test(c.innerText),
    visualFrame:[...c.querySelectorAll('a,figure,[role="img"]')].some(e=>e.tagName!=="A"||e.matches('[aria-label^="Explore "][aria-label$=" destination guide"]')||[...e.classList].some(x=>x.startsWith("aspect-"))),
    source:source(c),license:license(c),images:[...c.querySelectorAll("img")].map(i=>imgData(i,c))};
  }),images:all.map(i=>imgData(i,i.closest("article")))};
 },selector);
}

async function live(){
 const {chromium}=await import("playwright");
 const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8")).assets;
 const byPath=reviewedAssets(read("../public/images/destinations/attribution.json"),read("../src/lib/media/location-assets.json"));
 mkdirSync(out,{recursive:true});
 const report={origin,checkedAt:new Date().toISOString(),contract:"featured-landing-and-explicit-az",previous18Of18AzCoverage:"Not asserted by the current, mixed-media directory contract",pages:[],failures:[]};
 const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 try{
  for(const width of [1440,390]){
   const ctx=await browser.newContext({viewport:{width,height:900},locale:"en-IN",colorScheme:"light"});
   await ctx.route("**/*",route=>{
    const req=route.request(),u=new URL(req.url());
    return req.method()==="GET"&&(u.origin===origin||req.resourceType()==="image")?route.continue():route.abort();
   });
   async function check(mode,path,run){
    const page=await ctx.newPage(),entry={path,mode,width,cards:[]};report.pages.push(entry);
    const fail=msg=>report.failures.push(mode+" "+width+" "+msg);
    try{
     const response=await page.goto(origin+path,{waitUntil:"domcontentloaded",timeout:60000});
     assert.ok(response?.ok(),"HTTP "+response?.status());
     assert.equal(new URL(page.url()).pathname,new URL(path,origin).pathname);
     assert.equal(new URL(page.url()).search,new URL(path,origin).search);
     await run(page,entry,fail);
     await page.screenshot({path:out+"/"+width+"-"+mode+".png",fullPage:true,timeout:20000}).catch(()=>fail("page screenshot unavailable"));
    }catch(e){
      fail(String(e).slice(0,400));
      entry.observedPath=new URL(page.url()).pathname+new URL(page.url()).search;
      entry.observedStatus=await page.locator("#discover span[role=status]").allTextContents().catch(()=>[]);
      await page.screenshot({path:out+"/"+width+"-"+mode+"-failure.png",timeout:7000}).catch(()=>{});
    }finally{await page.close();}
   }
   let navigatedRecords;
   await check("featured","/destinations",async(page,entry,fail)=>{
    await page.getByRole("heading",{name:"Featured Destinations",level:1,exact:true}).waitFor({timeout:20000});
    const browse=page.getByRole("link",{name:"Browse all cities A–Z",exact:true});
    assert.equal(await browse.getAttribute("href"),azHref);
    const snap=await capture(page,'#discover[aria-label="Featured destination guides"] article');
    entry.cards=snap.cards;
    for(const message of [...inspectFeatured(snap.cards,byPath),...duplicatePhotos(snap.images,byPath)])fail(message);
    await browse.click();
    await page.waitForURL(u=>u.pathname==="/destinations"&&u.search==="?sort=name"&&u.hash==="#discover",{timeout:25000});
    await page.getByRole("heading",{name:"Explore destinations",exact:true}).waitFor({timeout:25000});
    assert.equal(await page.getByRole("heading",{name:"Featured Destinations",level:1,exact:true}).count(),0,"Featured landing persisted after A–Z navigation");
    const navRows=page.locator("#discover article");
    await navRows.nth(17).waitFor({state:"attached",timeout:25000});
    navigatedRecords=await navRows.evaluateAll(cards=>cards.map(c=>c.querySelector('a[href^="/destinations/"]')?.getAttribute("href")));
    await page.goBack({waitUntil:"domcontentloaded"});
    await page.getByRole("heading",{name:"Featured Destinations",level:1,exact:true}).waitFor({timeout:25000});
   });
   await check("directory-az",azHref,async(page,entry,fail)=>{
    await page.getByRole("heading",{name:"Explore destinations",exact:true}).waitFor({timeout:25000});
    assert.equal(await page.getByRole("heading",{name:"Featured Destinations",level:1,exact:true}).count(),0);
    if(width<1024)await page.locator("#discover details summary").filter({hasText:"Refine your search"}).click();
    const sorter=page.locator('#discover select[name="sort"]:visible');
    assert.equal(await sorter.inputValue(),"name");
    const pageStatus=page.locator('#discover span[role="status"]');
    const status=await pageStatus.innerText();
    // The bounded index can omit an exact total; require the honest label and
    // below prove the pagination works by opening a distinct page.
    assert.match(status,/^(?:18 on this page · Page 1|[\d,]+ matches · Page 1 of (?:[2-9]|[1-9]\d+))$/i);
    assert.doesNotMatch(await page.locator("#discover").innerText(),/temporarily unavailable|photo unavailable|rights-approved photo pending/i);
    await page.locator("#discover article").nth(17).waitFor({state:"attached",timeout:25000});
    const snap=await capture(page,"#discover article");entry.cards=snap.cards;
    if(navigatedRecords)assert.deepEqual(snap.cards.map(c=>c.href),navigatedRecords,"Linked and direct A–Z page-one identities must agree");
    const {coverage,failures}=inspectDirectory(snap.cards,byPath);entry.coverage=coverage;
    for(const message of [...failures,...duplicatePhotos(snap.cards.flatMap(c=>c.images),byPath)])fail(message);
    const expectedUrl=(url,number,fragment=false)=>url.origin===origin&&url.pathname==="/destinations"&&
      url.search===(number===1?"?sort=name":"?sort=name&page=2")&&(!fragment||url.hash==="#discover");
    const nav=page.getByRole("navigation",{name:"Destination pages",exact:true});
    async function openDirectoryPage(label,number){
      const link=nav.getByRole("link",{name:label,exact:true});
      const href=await link.getAttribute("href");
      assert.ok(href&&expectedUrl(new URL(href,origin),number,true),label+" must retain A–Z and native page scope");
      const [response]=await Promise.all([
        page.waitForResponse(res=>res.request().method()==="GET"&&res.request().isNavigationRequest()&&
          expectedUrl(new URL(res.url()),number),{timeout:35000}),
        link.click(),
      ]);
      assert.equal(response.status(),200,label+" must fetch the actual HTML document");
      await page.waitForURL(url=>expectedUrl(url,number,true),{waitUntil:"domcontentloaded",timeout:35000});
    }
    async function exactRecords(number){
      const status=page.locator('#discover span[role="status"]').filter({hasText:number===1?/\bPage 1(?: of \d+)?$/i:/\bPage 2(?: of \d+)?$/i});
      await status.waitFor({timeout:35000});
      const rows=page.locator('#discover[data-catalog-state="catalog"] article');
      await rows.nth(17).waitFor({state:"attached",timeout:35000});
      assert.equal(await rows.count(),18);
      const ids=await rows.evaluateAll(cards=>cards.map(c=>c.querySelector('h4 a[href^="/destinations/"]')?.getAttribute("href")));
      assert.ok(ids.every(Boolean)&&new Set(ids).size===18, "Each page must show 18 unique real city links");
      return ids;
    }
    const firstIds=snap.cards.map(c=>c.href);
    await openDirectoryPage("Next",2);
    const nextIds=await exactRecords(2);
    assert.ok(nextIds.every(link=>!firstIds.includes(link)),"Page two must contain different city links");
    entry.pageTwoDistinctRecords=nextIds.length;
    await page.goBack({waitUntil:"domcontentloaded",timeout:35000});
    await page.waitForURL(url=>expectedUrl(url,1,true),{waitUntil:"domcontentloaded",timeout:35000});
    assert.deepEqual(await exactRecords(1),firstIds,"Browser Back must restore the first catalogue page");
    entry.browserBackRestoredRecords=firstIds.length;
    await openDirectoryPage("Next",2);
    assert.deepEqual(await exactRecords(2),nextIds,"Next must reproduce the second catalogue page");
    await openDirectoryPage("Previous",1);
    assert.deepEqual(await exactRecords(1),firstIds,"Previous must restore the identical first catalogue page");
    entry.previousRestoredRecords=firstIds.length;
   });
   await check("guides","/guides",async(page,entry,fail)=>{
    await page.locator("main article").first().waitFor({timeout:20000});
    const snap=await capture(page,"main article");entry.cards=snap.cards;
    for(const message of [...inspectGuides(snap.cards,byPath),...duplicatePhotos(snap.images,byPath)])fail(message);
    for(const city of guidePlaces.keys()){
     const card=page.locator("main article").filter({has:page.getByRole("heading",{name:city,exact:true})});
     if(await card.count()===1)await card.screenshot({path:out+"/"+width+"-"+city.toLowerCase()+".png",timeout:10000}).catch(()=>fail("screenshot missing "+city));
    }
   });
   await ctx.close();
  }
 }finally{await browser.close();writeFileSync(out+"/evidence.json",JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
 assert.equal(report.failures.length,0,"TASK08 live media acceptance failed; inspect evidence.json");
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await live();
