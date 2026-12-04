/** Local UI verification. Start Next with the isolated read-only fixtures when
 * testing catalogue cards; this runner never books, pays or writes to a server. */
import assert from 'node:assert/strict';
import {load} from '../tests/helpers/load-local-media.mjs';
const {knownLocalAsset}=load('src/lib/media/mediaRegistry.ts');
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.GTH_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.GTH_QA_BASE||'http://127.0.0.1:3000';
const output=process.env.GTH_QA_OUTPUT||'/tmp/gth-pwa-reference-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.GTH_CHROME_PATH?{executablePath:process.env.GTH_CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[];
const errors=[];
try{
 for(const width of [320,390,768,1440])for(const theme of ['day','night']){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,isMobile:width<640,hasTouch:true});
  await context.addInitScript(value=>localStorage.setItem('theme-mode',value),theme);
  // Supplier checkout is outside the scope of a local visual test.
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   return url.origin===new URL(base).origin||['data:','blob:'].includes(url.protocol)?route.continue():route.abort();
  });
  const page=await context.newPage();
  let hotelReads=0;
  await page.route('**/api/hotels/discovery*',route=>{
   hotelReads++;
   return route.fulfill({json:{scope:{country:'IN',city:'Mumbai',page:1},countries:[{code:'IN',name:'India'}],nearby:[],items:[{id:'lp-qa-preview',name:'QA Cached Hotel Preview',city:'Mumbai',address:'Local browser fixture only',image:null,stars:null}],available:true,hasMore:false}});
  });
  page.on('pageerror',error=>errors.push({width,theme,message:error.message}));
  for(const [route,name] of [['/app','home'],['/app/destinations','destinations'],['/app/property','property'],['/app/tenders','tenders'],['/app/packages','packages'],['/app/hotels','hotels'],['/app/flights','flights'],['/app/services/tickets','tickets'],['/app/services/stadiums','stadiums']]){
   hotelReads=0;
   const response=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:90000});
   assert.equal(response.status(),200,route+' must render');
   await page.locator('.gth-app-header').waitFor();
   await page.waitForFunction(()=>{const button=document.querySelector('button[aria-label="App currency"]');return button&&!button.disabled;});
   await page.waitForFunction(value=>document.documentElement.classList.contains('dark')===(value==='night'),theme);
   const measured=await page.evaluate(()=>({screen:innerWidth,document:document.documentElement.scrollWidth,nav:document.querySelector('.gth-app-navigation')?.getBoundingClientRect().height}));
   assert.ok(measured.document<=measured.screen+1,`${name}/${width}/${theme} overflow: ${JSON.stringify(measured)}`);
   if(width<768)assert.ok(measured.nav>=64,`${name}: app navigation touch targets`);else assert.ok(await page.getByRole('navigation',{name:'Desktop app sections',exact:true}).isVisible());
   assert.equal(await page.getByRole('navigation',{name:'GTH PRO app navigation',exact:true}).count(),width<768?1:0);
   assert.equal(await page.locator('.gth-app').count(),1,'One global app style boundary');
   const surfaces=await page.locator('.gth-app-header-actions').evaluate(root=>[...root.querySelectorAll(':scope > button,:scope > label')].map(node=>({shadow:getComputedStyle(node).boxShadow,radius:getComputedStyle(node).borderRadius})));
   assert.equal(surfaces.length,3,'One theme toggle and two preference controls');
   assert.ok(surfaces.every(surface=>surface.shadow===surfaces[0].shadow&&surface.radius===surfaces[0].radius),'Locale controls inherit the existing theme toggle surface');
   assert.ok(await page.getByLabel('App currency',{exact:true}).isVisible());
   assert.ok(await page.getByLabel('App language',{exact:true}).isVisible());
   if(name==='home'){
    await page.getByLabel('App currency',{exact:true}).click();
    const sheet=page.getByRole('dialog',{name:'Your currency',exact:true});
    assert.ok(await sheet.evaluate(el=>el.matches(':modal')),'Native modal traps focus');
    for(let i=0;i<4;i++)await page.keyboard.press('Tab');
    assert.ok(await sheet.evaluate(el=>el.contains(document.activeElement)),'Keyboard focus stays inside the panel');
    if(width===390)await page.screenshot({path:`${output}/currency-sheet-${theme}.png`});
    await sheet.getByLabel('Choose currency',{exact:true}).selectOption('USD');
    await sheet.getByRole('button',{name:'Done',exact:true}).click();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='App currency');
    assert.equal(await page.getByLabel('App currency',{exact:true}).textContent(),'USD');
    assert.ok(await page.getByLabel('App currency',{exact:true}).evaluate(el=>el===document.activeElement),'Focus returns to the trigger');
    await page.getByLabel('App currency',{exact:true}).click();
    await page.getByLabel('Choose currency',{exact:true}).selectOption('INR');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    await page.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(await page.getByRole('dialog').count(),0,'Escape closes the modal');
    await page.getByRole('group',{name:'Search service',exact:true}).getByRole('button',{name:'Hotels',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('form[action="/app/search"] input[name="category"]')?.value==='hotel');
    assert.equal(await page.locator('form[action="/app/search"] input[name="category"]').inputValue(),'hotel');
    await page.getByRole('group',{name:'Search service',exact:true}).getByRole('button',{name:'All',exact:true}).click();
    if(width<768){
     const appNav=page.getByRole('navigation',{name:'GTH PRO app navigation',exact:true});
     assert.equal(await appNav.locator('a,button').count(),5,'Five thumb-zone destinations');
     await appNav.getByRole('button',{name:'Menu and saved research',exact:true}).click();
     assert.equal(await page.getByRole('dialog').getByRole('link',{name:'Research Desk',exact:true}).getAttribute('href'),'/app/board');
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    }
    assert.equal(await page.getByRole('search',{name:'GTH PRO Home search',exact:true}).count(),1);
    assert.equal(await page.getByRole('link',{name:'GTH PRO Home',exact:true}).getAttribute('href'),'/app');
    assert.ok(await page.getByRole('searchbox',{name:'What would you like to find?'}).isVisible());
    await page.waitForFunction(()=>{
     const probe=document.createElement('button');probe.className='gth-btn-gold';probe.hidden=true;document.body.append(probe);
     const global=getComputedStyle(probe),button=getComputedStyle(document.querySelector('button[aria-label="Search GTH PRO"]'));
     const match=global.backgroundImage===button.backgroundImage&&global.color===button.color;probe.remove();return match;
    });
    const pictures=page.locator('.gth-app-destination-rail');
    assert.equal(await pictures.locator('img').count(),3,'Three complete local destination cards remain available');
    assert.ok((await pictures.locator('img').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('src')))).every(src=>knownLocalAsset(src)&&src.endsWith('.webp')),'Home photos are bounded static thumbnails without runtime transforms');
    assert.ok(await page.locator('[data-app-editorial-hero] img').isVisible(),'The app has one static editorial hero');
    assert.equal(await page.locator('.gth-app-service').count(),4);
    assert.ok((await page.locator('.gth-app-service').last().boundingBox()).y<700,'All four main services stay in the first mobile screen');
    assert.equal(await page.getByRole("region",{name:"GTH Worldwide Stays hotel cards",exact:true}).count(),1,"Home keeps real geo-scoped supplier content, without a fixed-city rate widget");
    const links=await page.locator('.gth-app-service').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
    assert.ok(links.every(href=>href.startsWith('/app/')),'Service shortcuts remain inside installed scope');
   }
   assert.equal(await page.getByRole('navigation',{name:'Connected GTH PRO services',exact:true}).getByRole('link').count(),10,'Shared interlinking is present on every route');
   if(name==='tickets'||name==='stadiums'){
    const rail=page.locator('[data-matchday-hubs]');
    assert.equal(await rail.getByRole('link').count(),3,'Three featured stadium hubs');
    for(const picture of await rail.locator('img').all()){
     await picture.scrollIntoViewIfNeeded();
     await picture.evaluate(image=>image.decode());
     assert.ok(await picture.evaluate(image=>image.naturalWidth>0),'Every venue illustration loads when revealed');
    }
    assert.equal(await page.getByRole('navigation',{name:'Matchday travel',exact:true}).getByRole('link').count(),4);
    await page.getByRole('button',{name:/Browse all .* venues/}).click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-matchday-hubs] a').length===11);
    assert.equal(await rail.getByRole('link').count(),11,'All reviewed venues remain reachable');
    await page.getByRole('searchbox',{name:'Find a stadium or city',exact:true}).fill('Mumbai');
    await page.waitForFunction(()=>document.querySelectorAll('[data-matchday-hubs] a').length===1);
    assert.equal(await rail.getByRole('link').count(),1,'Local venue filtering hides unrelated stadiums');
    await rail.getByRole('link').click();
    await page.waitForURL(url=>url.searchParams.get('venue')==='wankhede-stadium');
    await page.waitForFunction(()=>document.querySelector('#matchday-venue-title')?.textContent==='Wankhede Stadium');
    assert.equal(await page.locator('#matchday-venue-title').textContent(),'Wankhede Stadium');
    assert.ok((await page.getByRole('link',{name:'Find stays in Mumbai',exact:true}).getAttribute('href')).includes('city=Mumbai'));
    assert.equal(await page.getByRole('link',{name:'Event calendar',exact:true}).getAttribute('target'),'_blank','Organizer remains responsible for the event');
    await page.getByRole('searchbox',{name:'Find a stadium or city',exact:true}).fill('unknown-venue-qa');
    await page.waitForFunction(()=>document.querySelectorAll('[data-matchday-hubs] a').length===0);
    assert.equal(await rail.getByRole('link').count(),0,'No invented match for an unknown venue');
    await page.getByRole('searchbox',{name:'Find a stadium or city',exact:true}).fill('');
    await page.getByText('Worldwide sports, concerts & theatre',{exact:true}).click();
    await page.getByRole('searchbox',{name:'Event, artist, team, city or venue',exact:true}).fill('MCG');
    await page.waitForFunction(()=>document.querySelector('#worldwide-ticket-search-title')?.closest('section')?.querySelectorAll('article').length===1);
    const guide=page.getByRole('link',{name:'Explore venue guide',exact:true});
    assert.equal(await guide.count(),1);
    assert.ok((await guide.getAttribute('href')).startsWith('/app/services/stadiums?venue=melbourne-cricket-ground'),'Directory keeps venue exploration inside the PWA');
    await page.getByText('Worldwide sports, concerts & theatre',{exact:true}).click();
    await page.goto(base+route,{waitUntil:'domcontentloaded'});
   }
   if(name==='destinations'){
    await page.getByRole('button',{name:'Refine filters',exact:true}).click();
    await page.getByLabel('Country',{exact:true}).selectOption('IN');
    await page.getByRole('button',{name:'Apply filters',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('country')==='IN');
    assert.equal(await page.getByLabel('Country',{exact:true}).inputValue(),'IN');
    await page.getByRole('button',{name:'Refine filters',exact:true}).click();
    await page.getByLabel('Country',{exact:true}).selectOption('JP');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
    await page.getByRole('button',{name:'Search',exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get('country')==='JP');
    assert.equal(await page.getByLabel('Country',{exact:true}).inputValue(),'JP','Closing a filter sheet preserves values in the native GET form');
    assert.ok(await page.locator('.gth-app-records-grid').count()>0,'Destination result grid survives filtering');
   }
   if(name==='hotels'){
    const discovery=page.locator('section[aria-labelledby="hotel-local-title"]');
    // Latest main intentionally mounts this lightweight client preview in the
    // static hotel shell; the Home wrapper retains separate lazy mounting.
    await discovery.scrollIntoViewIfNeeded();
    await page.getByRole('heading',{name:'QA Cached Hotel Preview',exact:true}).waitFor();
    assert.ok(hotelReads>=1&&hotelReads<=2,'One content load; development Strict Mode may abort and repeat its initial effect');
    const handoff=await discovery.getByRole('link',{name:'Check rooms at QA Cached Hotel Preview',exact:true}).getAttribute('href');
    assert.ok(handoff.includes('/hotels/lp-qa-preview'),'Supplier hotel identity survives handoff');
    assert.ok(!handoff.includes('api-key'),'No private credential in booking link');
   }
   if(width===390){if(name==='home')await page.goto(base+'/app',{waitUntil:'networkidle'});await page.screenshot({path:`${output}/${name}-${theme}.png`,fullPage:name!=='home'});}
   results.push({page:name,width,theme,status:response.status(),...measured});
   console.log('UI_PASS',width,theme,name);
  }
  // Existing service preference editing remains a real device-local action.
  await page.goto(base+'/app',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>{const button=document.querySelector('button[aria-label="App currency"]');return button&&!button.disabled;});
  await page.getByRole('button',{name:'Edit favourites',exact:true}).click();
  await page.getByRole('button',{name:'Pin Hotels',exact:true}).click();
  await page.getByRole('button',{name:'Unpin Hotels',exact:true}).waitFor();
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('searchbox',{name:'What would you like to find?'}).fill('construction tender');
  await page.getByRole('button',{name:'Search GTH PRO',exact:true}).click();
  await page.waitForURL(url=>url.pathname==='/app/tenders');
  assert.ok(new URL(page.url()).searchParams.get('q')?.includes('construction'));
  const nav=page.getByRole('navigation',{name:'GTH PRO app navigation',exact:true});
  if(width<768)assert.equal(await nav.getByRole('button',{name:'Property and Tenders',exact:true}).getAttribute('aria-current'),'page');
  // Verify a real catalogue card can still be saved and resumed without a server write.
  await page.goto(base+'/app/destinations',{waitUntil:'domcontentloaded'});
  const save=page.getByRole('button',{name:/^Save .* to Research Desk$/}).first();
  if(await save.count()){
   await save.click();
   await page.getByRole('button',{name:/^Remove .* from Research Desk$/}).first().waitFor();
   await page.getByRole('navigation',{name:'Connected GTH PRO services',exact:true}).getByRole('link',{name:'Research Desk',exact:true}).click();
   await page.getByRole('heading',{name:'Everything you saved. One place.',exact:true}).waitFor();
   assert.ok(await page.getByRole('button',{name:/Remove/}).count()>0,'Saved research remains available');
  }
  await context.close();
 }
 assert.deepEqual(errors,[],'No client runtime exceptions');
 await writeFile(output+'/results.json',JSON.stringify({results,errors,scope:'Local UI checks; supplier network intentionally blocked, no production booking or DB writes.'},null,2));
 console.log(JSON.stringify({passed:results.length,errors:errors.length,output}));
}finally{await browser.close();}
