/** Pixel/interaction contracts for the owner-approved token-only /app polish. */
import assert from 'node:assert/strict';
import {load} from '../tests/helpers/load-local-media.mjs';
const {knownLocalAsset}=load('src/lib/media/mediaRegistry.ts');
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.GTH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.GTH_QA_BASE||'http://127.0.0.1:3000';
const output=process.env.GTH_QA_OUTPUT||'/tmp/gth-app-home-polish';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:['--no-sandbox']});
const results=[];
const transparentShadow=value=>value==='none'||value.split(/,(?![^()]*\))/).every(part=>/rgba\(0, 0, 0, 0\)/.test(part));
try{
 for(const width of [320,390,1440])for(const theme of ['day','night']){
  const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768});
  await context.addInitScript(mode=>localStorage.setItem('theme-mode',mode),theme);
  await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/app',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(mode=>document.documentElement.classList.contains('dark')===(mode==='night'),theme);
  await page.locator('[data-app-editorial-hero] img').evaluate(image=>image.decode());
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('.gth-app-destination-card img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  const metrics=await page.evaluate(()=>{
   const box=node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};
   const hero=document.querySelector('[data-app-editorial-hero]');
   const search=document.querySelector('#ecosystem-search');
   const buttons=[...document.querySelectorAll('.gth-app-header-actions > button')];
   const nav=document.querySelector('.gth-app-navigation');
   const active=[...nav.querySelectorAll('[aria-current="page"]')];
   const title=document.querySelector('[data-app-editorial-hero] h1');
   const appearance=node=>{const style=getComputedStyle(node);return {background:style.backgroundColor,image:style.backgroundImage,color:style.color};};
   const probe=document.createElement('button');probe.className='gth-btn-gold';probe.hidden=true;document.body.append(probe);
   const globalButton=appearance(probe);probe.remove();
   return {
    overflow:document.documentElement.scrollWidth>innerWidth,
    hero:box(hero),search:box(search),trust:box(document.querySelector('[data-app-trust]')),nav:box(nav),
    gallery:[...document.querySelectorAll('.gth-app-destination-card')].map(card=>({box:box(card),caption:box(card.querySelector('[data-app-destination-caption]')),image:card.querySelector('img').getAttribute('src')})),
    headlineFont:getComputedStyle(title).fontFamily,
    image:hero.querySelector('img').getAttribute('src'),
    controls:buttons.map(node=>({box:box(node),shadow:getComputedStyle(node).boxShadow,border:getComputedStyle(node).borderTopWidth})),
    active:active.map(node=>node.getAttribute('aria-label')),focusVisible:nav.querySelectorAll(':focus-visible').length,
    itemBorders:[...nav.querySelectorAll('a,button')].map(node=>getComputedStyle(node).borderTopWidth),
    cards:[...document.querySelectorAll('.gth-app-service')].map(node=>({box:box(node),lines:[...node.querySelectorAll('strong,small')].map(text=>({value:text.textContent,scroll:text.scrollWidth,width:text.clientWidth,whiteSpace:getComputedStyle(text).whiteSpace}))})),
    submit:appearance(document.querySelector('button[aria-label="Search GTH PRO"]')),
    selectedCategory:appearance(document.querySelector('[aria-label="Search service"] [aria-pressed="true"]')),globalButton,
   };
  });
  await writeFile(`${output}/latest-${width}-${theme}.json`,JSON.stringify(metrics,null,2));
  assert.equal(metrics.overflow,false,'No page overflow');
  assert.ok(metrics.search.y<metrics.hero.bottom&&metrics.search.bottom>metrics.hero.bottom,'Search docks across the hero lower edge');
  assert.ok(knownLocalAsset(metrics.image)&&metrics.image.endsWith('.webp'),'Bundled static WebP');
  assert.equal(metrics.gallery.length,3,'All three city guides remain available');
  assert.ok(metrics.gallery.every(card=>card.box.height>=160&&card.box.bottom-card.caption.bottom>=6&&card.box.bottom-card.caption.bottom<=12),'Full-bleed photos have correctly docked lower glass captions');
  assert.ok(metrics.gallery.every(card=>knownLocalAsset(card.image)&&card.image.endsWith('.webp')),'The gallery stays on existing bounded static WebPs');
  if(width<768)assert.equal(metrics.gallery.filter(card=>card.box.x>=0&&card.box.right<=width).length,2,'Two complete large destination cards fit the first view');
  assert.ok(metrics.controls.every(control=>transparentShadow(control.shadow)&&control.border==='1px'),'Header controls use hairline borders without heavy shadows');
  assert.equal(new Set(metrics.cards.map(card=>card.box.height)).size,1,'All four essential cards have identical height');
  assert.ok(metrics.cards.every(card=>card.lines.every(line=>line.scroll<=line.width+1&&line.whiteSpace==='nowrap')),'No card title or subtitle clips or wraps');
  assert.deepEqual(metrics.submit,metrics.globalButton,'Search preserves the original centralized Day/Night button palette');
  assert.deepEqual(metrics.selectedCategory,metrics.globalButton,'Active categories follow the same original theme palette');
  if(width<768){
   assert.deepEqual(metrics.active,['Explore'],'Exactly one current navigation tab');
   assert.equal(metrics.focusVisible,0,'No initial focus box on Saved or any tab');
   assert.ok(metrics.itemBorders.every(border=>border==='0px'),'No competing active top borders');
   assert.ok(metrics.trust.bottom<=metrics.nav.y-8,'The complete trust strip clears the sticky navigation');
  }
  assert.equal(await page.locator('#ecosystem-search svg').count(),1,'Only the submit arrow remains; no duplicate decorative search icon');
  if(width===390)await page.screenshot({path:`${output}/app-home-${theme}-390.png`});
  if(width===1440)await page.screenshot({path:`${output}/app-home-${theme}-1440.png`});
  for(const rail of [page.getByRole('group',{name:'Search service',exact:true}),page.getByRole('navigation',{name:'More travel services',exact:true})]){
   await rail.scrollIntoViewIfNeeded();
   for(const pill of await rail.locator('button,a').all()){
    await pill.scrollIntoViewIfNeeded();
    const state=await pill.evaluate(node=>({scroll:node.scrollWidth,width:node.clientWidth,shadow:getComputedStyle(node).boxShadow}));
    assert.ok(state.scroll<=state.width+1,'Every pill has enough space for its whole label');
    assert.ok(transparentShadow(state.shadow),'No rectangular shadow clipping in a scroll rail');
   }
  }
  for(const card of await page.locator('.gth-app-destination-card').all()){
   await card.scrollIntoViewIfNeeded();
   const unclipped=await card.locator('strong,small').evaluateAll(nodes=>nodes.every(node=>node.scrollWidth<=node.clientWidth+1));
   assert.ok(unclipped,'Every city and country caption fits after swiping');
  }
  if(width===390){
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.locator('.gth-app-destination-rail').evaluate(rail=>rail.scrollTo({left:rail.scrollWidth,behavior:'instant'}));
   await page.waitForFunction(()=>{const rail=document.querySelector('.gth-app-destination-rail');return rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-1;});
   await page.screenshot({path:`${output}/app-gallery-${theme}-390.png`});
  }
  assert.deepEqual(errors,[]);
  results.push({width,theme,...metrics});
  console.log('HOME_POLISH_PASS',width,theme);
  await context.close();
 }
 await writeFile(output+'/results.json',JSON.stringify({results},null,2));
 console.log(JSON.stringify({passed:results.length,output}));
}finally{await browser.close();}
