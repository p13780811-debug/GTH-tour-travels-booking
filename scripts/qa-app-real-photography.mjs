/** Read-only mobile proof of exact photo identity; no supplier or DB network. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {load} from '../tests/helpers/load-local-media.mjs';
const {chromium}=await import(process.env.GTH_PLAYWRIGHT_MODULE||'playwright');
const {stadiums}=load('src/lib/travel/stadiums.ts');
const {approvedLocationPhotos}=load('src/lib/media/locationMedia.ts');
const base=process.env.GTH_QA_BASE||'http://127.0.0.1:3000',origin=new URL(base).origin;
const output=process.env.GTH_QA_OUTPUT||'/tmp/gth-app-real-photo-qa';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:['--no-sandbox']});
const results=[],errors=[];
try{
 for(const theme of ['day','night']){
  for(const venue of stadiums){
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,extraHTTPHeaders:{'cf-ipcountry':venue.countryCode,'cf-ipcity':encodeURIComponent(venue.city)}});
   await context.addInitScript(theme=>localStorage.setItem('theme-mode',theme),theme);
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
   const response=await page.goto(base+'/app/services/stadiums',{waitUntil:'domcontentloaded'});assert.ok(response.ok());
   await page.getByRole('button',{name:theme==='day'?'Switch to night theme':'Switch to day theme'}).waitFor();
   const first=page.locator('[data-matchday-hubs] > a').first();
   assert.ok((await first.getAttribute('href')).includes(venue.slug),'The local venue is first');
   const expected=approvedLocationPhotos.find(photo=>photo.entity.kind==='venue'&&photo.entity.slug===venue.slug);
   assert.ok(expected);const image=first.locator('img');assert.equal(await image.getAttribute('src'),expected.path);await image.evaluate(image=>image.decode());
   assert.equal(await page.getByRole('heading',{name:venue.name,exact:true,level:2}).count(),1,'The local venue guide opens automatically');
   assert.equal(await page.getByText(/Illustrative visual|AI illustrative|Guide artwork|City view/).count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.getByRole('button',{name:/Browse all .* venues/}).click();
   const all=page.locator('[data-matchday-hubs] img');assert.equal(await all.count(),stadiums.length);
   const urls=await all.evaluateAll(async images=>{for(const image of images){image.loading='eager';await image.decode();}return images.map(image=>image.getAttribute('src'));});
   assert.equal(new Set(urls).size,stadiums.length,'Every venue has its own photo');
   await page.screenshot({path:output+'/'+venue.slug+'-'+theme+'-390.png'});
   results.push({theme,city:venue.city,venue:venue.slug,photo:expected.path,count:urls.length});await context.close();
  }
 }
 assert.deepEqual(errors,[]);await writeFile(output+'/results.json',JSON.stringify({passed:results.length,results},null,2));console.log(JSON.stringify({passed:results.length,errors,output}));
}finally{await browser.close();}
