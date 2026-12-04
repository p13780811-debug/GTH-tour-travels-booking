/** Isolated browser contracts: canonical geo hints, existing free content and
 * native app workflows. Never purchases, writes to production or calls a paid API. */
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.GTH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.GTH_QA_BASE||'http://127.0.0.1:3000',origin=new URL(base).origin;
const output=process.env.GTH_QA_OUTPUT||'/tmp/gth-app-context-qa';
const supplierFixture=process.env.GTH_QA_SUPPLIER_FIXTURE==='1';
await mkdir(output,{recursive:true});
const fixturePhoto=await readFile('public/images/app/kolkata-420.webp');
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[],errors=[];
const audienceCases=[{city:'Kolkata',country:'IN',venue:'Eden Gardens',zone:'Asia/Kolkata'},{city:'Melbourne',country:'AU',venue:'Melbourne Cricket Ground',zone:'Australia/Melbourne'},{city:'Mumbai',country:'IN',venue:'Wankhede Stadium',zone:'Asia/Kolkata'},{city:'Tokyo',country:'JP',venue:'Tokyo Dome',zone:'Asia/Tokyo'},{city:'London',country:'CA',venue:null,zone:'America/Toronto'},{city:'Llanfairpwllgwyngyll',country:'GB',venue:null,zone:'Europe/London'},{city:'',country:'IN',venue:null,zone:'Asia/Kolkata'},{city:'',country:'',venue:null,zone:'Etc/UTC'}];
function hotelResponse(country,city){
 const position=city==='Melbourne'?[-37.8205,144.9835]:city==='Kolkata'?[22.5651,88.3435]:[35.7058,139.7521];
 return {available:true,scope:{country,city,page:1},countries:[{code:'IN',name:'India'},{code:'AU',name:'Australia'},{code:'JP',name:'Japan'}],nearby:city?[{id:'qa-source-hotel',name:'QA Source Hotel '+city,city,country,address:'Read-only browser fixture',image:null,stars:4,latitude:position[0],longitude:position[1]}]:[],items:[],hasMore:false};
}
async function setup(audience,width,theme){
 const context=await browser.newContext({viewport:{width,height:844},isMobile:width<768,hasTouch:width<768,timezoneId:audience.zone,extraHTTPHeaders:{...(audience.country?{'cf-ipcountry':audience.country}:{}),...(audience.city?{'cf-ipcity':encodeURIComponent(audience.city)}:{})}});
 await context.addInitScript(theme=>{try{localStorage.setItem('theme-mode',theme);}catch{/* Supplier iframes may have an opaque origin. */}},theme);
 const requests=[];
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());requests.push(url.pathname+url.search);
  if(url.protocol==='https:'&&url.host==='app.wegotrip.com'&&url.pathname.startsWith('/media/qa-'))return route.fulfill({body:fixturePhoto,contentType:'image/webp'});
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/api/hotels/discovery')return route.fulfill({json:hotelResponse(url.searchParams.get('country')||audience.country,url.searchParams.get('city')||audience.city)});
  if(url.pathname==='/api/hotels/reference/currencies')return route.fulfill({json:{items:[{code:'INR',name:'Indian Rupee'},{code:'USD',name:'US Dollar'}],source:'local'}});
  return route.continue();
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push({audience,width,theme,message:error.message,url:page.url()}));
 return {page,context,requests};
}
async function ready(page){
 await page.getByRole('heading',{name:'GTH PRO Home',exact:true}).waitFor({timeout:90000});
 await page.waitForFunction(()=>{const button=document.querySelector('button[aria-label="App currency"]');return button&&!button.disabled;});
 await page.evaluate(()=>document.fonts.ready);
 await page.locator('[data-app-editorial-hero] img').evaluate(image=>image.decode());
}
async function sheetReady(page){const sheet=page.locator('dialog[open]');await sheet.waitFor();await page.waitForFunction(()=>{const node=document.querySelector('dialog[open]');return node&&getComputedStyle(node).opacity==='1';});return sheet;}
try{
 for(const audience of audienceCases)for(const theme of ['day','night']){
  const {page,context,requests}=await setup(audience,390,theme);
  await page.goto(base+'/app',{waitUntil:'domcontentloaded',timeout:90000});await ready(page);
  const main=page.locator('main').first();
  assert.equal(await page.locator('.gth-app-brand svg').count(),1,'Crisp SVG logo is used by the app');
  assert.equal(await page.locator('.gth-app-brand video,.gth-app-brand img').count(),0,'No low-resolution circle in the app header');
  assert.ok(await main.getByRole('heading',{name:'Your everyday essentials',exact:true}).isVisible());
  const essentials=page.locator('.gth-app-service');assert.equal(await essentials.count(),4);
  assert.equal(new Set(await essentials.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height))).size,1);
  if(audience.country){
   const tender=new URL(await essentials.filter({hasText:'Tenders'}).getAttribute('href'),origin);
   assert.equal(tender.searchParams.get('country'),audience.country,'Tender shortcut uses the current country');
   if(audience.city){
    const hotel=new URL(await essentials.filter({hasText:'Hotels'}).getAttribute('href'),origin);
    assert.equal(hotel.searchParams.get('city'),audience.city);assert.equal(hotel.searchParams.get('country'),audience.country);
    await main.getByRole('heading',{name:'Around '+audience.city,exact:true}).waitFor();
   }
  }
  if(audience.venue){const local=main.getByRole('button',{name:new RegExp(audience.venue)});assert.equal(await local.count(),1);const photo=local.locator('img');assert.equal(await photo.count(),1,'Exact venue has its own photograph');assert.match(await photo.getAttribute('src'),/^\/images\/locations\/.*--1\.webp$/);assert.ok(!(await local.innerText()).includes('City view'));}
  else assert.equal(await main.getByRole('button',{name:/Melbourne Cricket Ground|Eden Gardens|Wankhede Stadium|Wembley Stadium/}).count(),0,'Missing or ambiguous geo never chooses a fixed venue');
  if(audience.city!=='Melbourne')assert.equal(await main.getByRole('button',{name:/Melbourne Cricket Ground/}).count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page overflow');
  assert.equal(await page.locator('.gth-app-navigation [aria-current="page"]').count(),1);
  assert.equal(await page.locator('.gth-app-navigation :focus-visible').count(),0);
  if(['Kolkata','Melbourne'].includes(audience.city))await page.screenshot({path:`${output}/home-${audience.city.toLowerCase()}-${theme}-390.png`});
  assert.ok(!requests.some(path=>/\/places|price[-/]?index|\/hotels\/rates|\/flights\/(search|book)/i.test(path)),'Home does not call a paid endpoint or a rate/booking API');
  results.push({kind:'geo-render',city:audience.city,country:audience.country,width:390,theme});console.log('GEO_PASS',audience.city||audience.country||'unknown',theme);await context.close();
 }
 for(const width of [320,1440])for(const theme of ['day','night']){
  const {page,context}=await setup(audienceCases[0],width,theme);await page.goto(base+'/app',{waitUntil:'domcontentloaded',timeout:90000});await ready(page);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const trigger=page.getByRole('button',{name:/Eden Gardens/});await trigger.click();const sheet=await sheetReady(page);
  await sheet.locator('[data-app-mission="matchday"]').waitFor({timeout:30000});
  assert.ok(await sheet.evaluate(node=>node.scrollWidth<=node.clientWidth+1),'The mission sheet and date fields fit');
  await sheet.getByText('Add dates & travellers',{exact:false}).click();
  assert.ok(await sheet.getByLabel('Departure / check-in',{exact:true}).isVisible());
  assert.ok(await sheet.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
  results.push({kind:'responsive-mission',width,theme});await context.close();
 }
 const {page,context,requests}=await setup(audienceCases[0],390,'day');
 await page.goto(base+'/app',{waitUntil:'domcontentloaded',timeout:90000});await ready(page);
 const input=page.getByRole('searchbox',{name:'What would you like to find?',exact:true});await input.focus();
 // The labelled section is a named region in the accessibility tree.
 await page.locator('section[aria-label="Visual search intents"]').waitFor();
 const ceiling=page.getByRole('link',{name:'Under ₹1,500',exact:true});assert.ok(await ceiling.isVisible());
 const ceilingUrl=new URL(await ceiling.getAttribute('href'),origin);assert.equal(ceilingUrl.pathname,'/app');assert.equal(ceilingUrl.searchParams.get('country'),'IN');assert.equal(ceilingUrl.searchParams.get('city'),'Kolkata');assert.equal(ceilingUrl.searchParams.get('maxPrice'),'1500');assert.equal(ceilingUrl.searchParams.get('currency'),'INR');
 await page.getByRole('button',{name:'Hide ideas',exact:true}).click();
 await page.getByRole('button',{name:/Eden Gardens/}).click();let sheet=await sheetReady(page);
 await sheet.locator('[data-app-mission="matchday"]').waitFor();
 await sheet.locator('[data-mission-hotel-fact]').filter({hasText:/returned hotel/}).waitFor();
 assert.match(await sheet.innerText(),/Eden Gardens/);assert.ok(!(await sheet.innerText()).includes('Melbourne'));
 assert.match(await sheet.innerText(),/straight-line to Eden Gardens/);
 await sheet.getByText('Add dates & travellers',{exact:false}).click();
 assert.equal(await sheet.getByLabel('Departure (optional)',{exact:true}).inputValue(),'','Already-local users do not receive a fixed Mumbai departure');
 const day=new Date();day.setUTCDate(day.getUTCDate()+12);const start=day.toISOString().slice(0,10);day.setUTCDate(day.getUTCDate()+2);const end=day.toISOString().slice(0,10);
 await sheet.getByLabel('Departure / check-in',{exact:true}).fill(start);await sheet.getByLabel('Return / check-out',{exact:true}).fill(end);
 await sheet.getByRole('button',{name:'Build my plan',exact:true}).click();
 await sheet.getByRole('status').filter({hasText:'2 nights'}).waitFor();
 const hotelLink=sheet.getByRole('link',{name:'See rooms & availability',exact:false});
 const handoff=new URL(await hotelLink.getAttribute('href'));
 assert.equal(handoff.hostname,'hotel.gthproglobal.com');assert.ok(handoff.pathname.includes('qa-source-hotel'));assert.equal(handoff.searchParams.get('checkin'),start);assert.equal(handoff.searchParams.get('checkout'),end);assert.equal(handoff.searchParams.get('currency'),'INR');
 await sheet.screenshot({path:output+'/mission-kolkata-day-390.png'});
 await page.keyboard.press('Escape');
 const resume=page.getByRole('complementary',{name:'Continue exploring on this device'});await resume.waitFor();assert.match(await resume.innerText(),/Kolkata/);
 const previousReads=requests.filter(path=>path.startsWith('/api/hotels/discovery')).length;
 await page.reload({waitUntil:'domcontentloaded'});await ready(page);
 await page.getByRole('complementary',{name:'Continue exploring on this device'}).getByRole('link').first().click();sheet=await sheetReady(page);
 await sheet.getByText('Add dates & travellers',{exact:false}).click();assert.equal(await sheet.getByLabel('Departure / check-in',{exact:true}).inputValue(),start);
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Choose your area',exact:true}).first().click();sheet=await sheetReady(page);
 await sheet.getByLabel('Country',{exact:true}).selectOption('JP');await sheet.getByLabel('City (optional)',{exact:true}).fill('Tokyo');await sheet.getByRole('button',{name:'Explore this area',exact:true}).click();
 await page.waitForURL(url=>url.pathname==='/app'&&url.searchParams.get('city')==='Tokyo'&&url.searchParams.get('country')==='JP');await ready(page);
 await page.getByRole('heading',{name:'Around Tokyo',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:/Eden Gardens/}).count(),0);assert.equal(await page.getByRole('button',{name:/Tokyo Dome/}).count(),1);
 await page.locator('.gth-app-destination-card').first().click();sheet=await sheetReady(page);assert.match(await sheet.innerText(),/Tokyo/);
 await sheet.getByRole('link',{name:'Stay',exact:false}).first().click();await page.waitForURL(url=>url.pathname==='/app/hotels');assert.equal(await page.locator('dialog[open]').count(),0,'Internal preview navigation closes the sheet');
 assert.ok(!requests.some(path=>/\/places|price[-/]?index|\/hotels\/rates|\/flights\/(search|book)/i.test(path)));
 results.push({kind:'smart-intents-mission-resume-area-preview',profileReadsBeforeReload:previousReads});
 await context.close();
 if(supplierFixture){
  const {page,context}=await setup(audienceCases[0],390,'day');
  await page.goto(base+'/app?country=IN&city=Kolkata&maxPrice=1500&currency=INR#app-supplier-tours',{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('[data-source-price]').first().waitFor({timeout:30000});
  const first=page.locator('[data-source-price]').first();assert.match(await first.innerText(),/INR\s*930/);
  const preview=page.getByRole('button',{name:/Preview QA Source Kolkata Audio Walk/});await preview.click();const sheet=await sheetReady(page);
  assert.match(await sheet.innerText(),/930/);assert.match(await sheet.innerText(),/Supplier-listed INR price/);
  const exact=new URL(await sheet.getByRole('link',{name:'View booking options',exact:false}).getAttribute('href'));assert.equal(exact.hostname,'wegotrip.com');assert.ok(/\/kolkata-d\d+\/qa-source-audio-p\d+\//.test(exact.pathname));
  await sheet.screenshot({path:output+'/supplier-preview-day-390.png'});await page.keyboard.press('Escape');
  results.push({kind:'supplier-price-and-exact-handoff'});await context.close();
 }
 assert.deepEqual(errors,[]);
 await writeFile(output+'/results.json',JSON.stringify({passed:results.length,errors,results},null,2));console.log(JSON.stringify({passed:results.length,errors:errors.length,output}));
}catch(error){let i=0;for(const context of browser.contexts())for(const page of context.pages())await page.screenshot({path:output+'/failure-'+(i++)+'.png'}).catch(()=>{});console.error(JSON.stringify({errors}));throw error;}finally{await browser.close();}
