import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const root='/tmp/gth-cruises-qa';await mkdir(root,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
function assertHttpsOrigin(value,hostname){
 const url=new URL(value);
 assert.equal(url.protocol,'https:');
 assert.equal(url.host,hostname);
 assert.equal(url.username,'');
 assert.equal(url.password,'');
 return url;
}
function assertExactHttps(value,hostname,pathname){
 const url=assertHttpsOrigin(value,hostname);
 assert.equal(url.pathname,pathname);
 assert.equal(url.search,'');
 assert.equal(url.hash,'');
 assert.equal(String(value),url.origin+pathname);
}

try{
 for(const width of [360,390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<600,hasTouch:width<600});
  let clickedAffiliate=null;
  let forwardedSearch=null;
  let exactProductSearch=null;
  // Verify the real server's first-hop response. Route interception does not
  // re-run for each URL in an HTTP redirect chain; receive the popup at the
  // first-party route instead of following a partner checkout in this test.
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin==='http://127.0.0.1:3000'&&url.pathname==='/cruises'&&url.searchParams.get('destination')==='Andaman'&&route.request().isNavigationRequest()){
    const response=await route.fetch({maxRedirects:0});
    assert.ok([302,303,307,308].includes(response.status()),'Unlisted destination must redirect on first click');
    forwardedSearch=new URL(response.headers().location);
    assertHttpsOrigin(forwardedSearch,url.searchParams.get('provider')==='klook'?'tp.media':'www.getyourguide.com');
    return route.fulfill({status:200,contentType:'text/html',body:'<h1>QA partner search receiver</h1>'});
   }
   if(url.origin==='http://127.0.0.1:3000'&&url.pathname==='/cruises'&&['Mumbai Private Sailing Yacht Cruise','Hooghly River Sunset Cruise','Goa Mandovi Dinner Cruise','Disney Adventure · 3-night cruise'].includes(url.searchParams.get('destination'))&&route.request().isNavigationRequest()){
    const response=await route.fetch({maxRedirects:0});
    assert.ok([302,303,307,308].includes(response.status()));
    exactProductSearch=response.headers().location;
    return route.fulfill({status:200,contentType:'text/html',body:'<h1>QA exact cruise product</h1>'});
   }
   if(url.origin==='http://127.0.0.1:3000'&&url.pathname.startsWith('/go/cruises/')&&route.request().isNavigationRequest()){
    const response=await route.fetch({maxRedirects:0});assert.equal(response.status(),302);
    clickedAffiliate=new URL(response.headers().location);
    assertHttpsOrigin(clickedAffiliate,'tp.media');
    return route.fulfill({status:200,contentType:'text/html',body:'<h1>QA referral receiver</h1>'});
   }
   if(url.origin==='http://127.0.0.1:3000')return route.continue();
   return route.abort();
  });
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:'A different way to see the world.'}).waitFor();
  assert.equal(await page.locator('[data-cruise]').count(),7);
  assert.equal(await page.locator('[data-india-cruise]').count(),6);
  const indiaPhotos={
   'goa-mandovi-dinner':'goa',
   'kerala-alleppey-houseboat':'kerala',
   'mumbai-harbour':'mumbai',
   'lakshadweep-cruises':'lakshadweep',
   'kolkata-river-cruises':'kolkata',
   'andaman-cruises':'andaman'
  };
  for(const [slug,place] of Object.entries(indiaPhotos)){
   const img=page.locator(`[data-india-cruise="${slug}"] img`);
   assert.equal(await img.count(),1,slug+' must have one photo');
   const localPhoto=new URL(await img.getAttribute('src'),page.url());
   assert.equal(localPhoto.origin,new URL(page.url()).origin);
   assert.equal(localPhoto.pathname,`/images/cruises/india-${place}.webp`);
   assert.equal(localPhoto.search,'');
   assert.equal(localPhoto.hash,'');
   assert.ok((await img.getAttribute('alt'))?.trim(),slug+' must have a photo description');
   await img.scrollIntoViewIfNeeded();
   await img.evaluate(element=>element.decode());
   assert.ok(await img.evaluate(element=>element.naturalWidth>0),slug+' photo must load and decode');
  }
  const goaHref=await page.locator('[data-india-cruise="goa-mandovi-dinner"] a').first().getAttribute('href');
  const keralaHref=await page.locator('[data-india-cruise="kerala-alleppey-houseboat"] a').first().getAttribute('href');
  assert.equal(new URL(new URL(goaHref).searchParams.get('u')).pathname,'/en-IN/activity/185166-goa-lexicon-dinner-cruise/');
  assert.equal(new URL(new URL(keralaHref).searchParams.get('u')).pathname,'/en-IN/activity/6620-alleppey-backwater-cruise-by-houseboat-cochin/');
  const mumbaiHref=await page.locator('[data-india-cruise="mumbai-harbour"] a').first().getAttribute('href');
  assertExactHttps(mumbaiHref,'gyg.me','/ZzIrHzQ9');
  const kolkataHref=await page.locator('[data-india-cruise="kolkata-river-cruises"] a').first().getAttribute('href');
  const kolkataUrl=new URL(kolkataHref);
  assert.equal(kolkataUrl.hostname,'www.getyourguide.com');
  assert.equal(kolkataUrl.pathname,'/kolkata-l275/kolkata-hooghly-river-sunset-cruise-with-snacks-drinks-t1250175/');
  assert.equal(kolkataUrl.searchParams.get('partner_id'),'DF3NBKA');
  assert.equal(kolkataUrl.searchParams.get('cmp'),'gthpro_cruises_kolkata');
  assert.equal(await page.locator('head script[data-gyg-partner-id="DF3NBKA"]').count(),1);
  for(const [slug,query] of [['lakshadweep-cruises','Lakshadweep cruise'],['andaman-cruises','Andaman cruise']]){
   const card=page.locator('[data-india-cruise="'+slug+'"]');
   const href=await card.locator('a').first().getAttribute('href');
   const url=new URL(href);
   assertHttpsOrigin(url,'www.getyourguide.com');
   assert.equal(url.pathname,'/s/');
   assert.equal(url.searchParams.get('q'),query);
   assert.equal(url.searchParams.get('partner_id'),'DF3NBKA');
   assert.equal(await card.locator('a[href*="klook.com"]').count(),0);
  }

  // Each India card title/image/CTA must point to precisely the same approved target.
  for(const slug of ['goa-mandovi-dinner','kerala-alleppey-houseboat','mumbai-harbour','lakshadweep-cruises','kolkata-river-cruises','andaman-cruises']){
   const card=page.locator('[data-india-cruise="'+slug+'"]');
   const links=await card.locator('a[href]').evaluateAll(elements=>elements.map(e=>e.getAttribute('href')));
   assert.equal(links.length,3,slug+' must have clickable image, title and action');
   assert.equal(new Set(links).size,1,slug+' destinations must not mix search and product URLs');
  }
  await page.getByRole('navigation',{name:'Browse GTH PRO travel categories'}).getByRole('link',{name:'Cruises',exact:true}).waitFor();
  assert.ok(await page.locator('html').evaluate(e=>e.scrollWidth)<=width+1);
  const links=await page.locator('[data-cruise] a').evaluateAll(elements=>elements.map(e=>e.getAttribute('href')));
  for(const link of links){
   const res=await context.request.get('http://127.0.0.1:3000'+link,{maxRedirects:0});assert.equal(res.status(),302);
   const target=new URL(res.headers().location);assertHttpsOrigin(target,'tp.media');assert.match(new URL(target.searchParams.get('u')).pathname,/\/activity\/\d+-/);
  }
  for(const img of await page.locator('[data-cruise] img').all()){
   await img.scrollIntoViewIfNeeded();await img.evaluate(element=>element.decode());
   assert.ok(await img.evaluate(element=>element.naturalWidth>0));
  }
  await page.getByRole('heading',{name:'A different way to see the world.'}).scrollIntoViewIfNeeded();
  await page.screenshot({path:`${root}/cruises-${width}-night.png`,fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Switch to day theme',exact:true}).click();
  await page.screenshot({path:`${root}/cruises-${width}-day.png`,fullPage:true,animations:'disabled'});
  // Capture the actual one-click redirect in a test-only receiver, without
  // visiting partner checkout or recording a fake supplier booking.
  const opened=context.waitForEvent('page');
  await page.locator('[data-cruise] a').first().click();
  const popup=await opened;await popup.getByRole('heading',{name:'QA referral receiver'}).waitFor();
  assert.equal(new URL(popup.url()).pathname,'/go/cruises/disney-adventure-3-nights');
  assertExactHttps(clickedAffiliate?.searchParams.get('u'),'www.klook.com','/en-IN/activity/142451-3-night-disney-adventure-cruise-from-singapore/');
  await popup.close();
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Singapore');
  await page.getByLabel('Cruise type',{exact:true}).selectOption('holiday');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.waitForURL(/destination=Singapore/);
  await page.getByRole('status').filter({hasText:'3 matching cruise options'}).waitFor();
  assert.equal(await page.locator('[data-cruise]').count(),3);
  await page.getByRole('link',{name:'Clear filters',exact:true}).click();
  await page.getByRole('status').filter({hasText:'13 matching cruise options'}).waitFor();
  assert.equal(await page.locator('[data-cruise]').count(),7);
  assert.equal(await page.getByRole('searchbox',{name:'Destination or cruise name'}).inputValue(),'');
  assert.equal(await page.getByLabel('Cruise type',{exact:true}).inputValue(),'');
  // Known Indian city filters on-site instead of redirecting to an unrelated search.
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Mumbai');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.waitForURL(/destination=Mumbai/);
  assert.equal(await page.locator('[data-cruise]').count(),0);
  assert.equal(await page.locator('[data-india-cruise]').count(),1);
  assertExactHttps(await page.locator('[data-india-cruise="mumbai-harbour"] h3 a').getAttribute('href'),'gyg.me','/ZzIrHzQ9');
  assert.ok(await page.locator('html').evaluate(e=>e.scrollWidth)<=width+1,'Mumbai mobile search overflow');
  // The exact title uses the same tracked product as its card, never generic results.
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Mumbai Private Sailing Yacht Cruise');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA exact cruise product'}).waitFor();
  assertExactHttps(exactProductSearch,'gyg.me','/ZzIrHzQ9');
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Hooghly River Sunset Cruise');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA exact cruise product'}).waitFor();
  assert.equal(exactProductSearch,kolkataHref);
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Goa Mandovi Dinner Cruise');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA exact cruise product'}).waitFor();
  assert.equal(exactProductSearch,goaHref);
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Disney Adventure · 3-night cruise');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA exact cruise product'}).waitFor();
  assert.equal(new URL(exactProductSearch,'http://127.0.0.1:3000').pathname,'/go/cruises/disney-adventure-3-nights');
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Andaman');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA partner search receiver'}).waitFor();
  assert.equal(forwardedSearch.pathname,'/s/');
  assert.equal(forwardedSearch.searchParams.get('q'),'Andaman cruise');
  assert.equal(forwardedSearch.searchParams.get('partner_id'),'DF3NBKA');
  assert.equal(await page.getByText('No matching cruises in this collection').count(),0);
  // Klook is still available when explicitly selected; test our first hop,
  // not the supplier's returned catalogue, which is controlled by Klook.
  await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
  await page.getByRole('searchbox',{name:'Destination or cruise name'}).fill('Andaman');
  await page.getByRole('combobox',{name:'Search provider'}).selectOption('klook');
  await page.getByRole('button',{name:'Show cruises',exact:true}).click();
  await page.getByRole('heading',{name:'QA partner search receiver'}).waitFor();
  assertHttpsOrigin(forwardedSearch,'tp.media');
  assert.equal(new URL(forwardedSearch.searchParams.get('u')).searchParams.get('query'),'Andaman cruise');
  // The directory is server-rendered before React attaches the filter handlers.
  await page.goto('http://127.0.0.1:3000/mega-aggregator', { waitUntil: 'networkidle' });
  const directory = page.locator('#ecosystem-directory');
  await directory.getByRole('heading', { name: 'Everything GTH PRO, in one place.' }).waitFor();
  const cruisesTile = directory.getByRole('link', { name: 'Cruises', exact: true });
  await directory.getByRole('button', { name: 'Real Estate', exact: true }).click();
  await cruisesTile.waitFor({ state: 'hidden' });
  await directory.getByRole('button', { name: 'Travel', exact: true }).click();
  await cruisesTile.waitFor();
  assert.ok(await page.locator('html').evaluate(element => element.scrollWidth) <= width + 1);
  await cruisesTile.click();
  await page.waitForURL('**/cruises');
  await page.locator('[data-cruise]').first().waitFor();
  // Test one real failed photo request without changing the checkout destination.
  if(width===390){
   await page.route('**/images/cruises/india-goa.webp',route=>route.abort());
   await page.goto('http://127.0.0.1:3000/cruises',{waitUntil:'domcontentloaded'});
   const card=page.locator('[data-india-cruise="goa-mandovi-dinner"]');
   await card.scrollIntoViewIfNeeded();
   await card.getByText('AI-generated illustration, not the booked vessel.',{exact:true}).waitFor();
   const art=card.getByRole('img');
   await art.evaluate(element=>element.decode());
   assert.ok(await art.evaluate(element=>element.naturalWidth>0));
   assert.deepEqual(await card.locator('a[href]').evaluateAll(links=>links.map(link=>link.getAttribute('href'))),[goaHref,goaHref,goaHref]);
  }
  await context.close();
 }
 console.log('PASS: seven international plus six Indian cards, exact title handoffs, shared image/title/CTA links, GYG and Klook search, mobile/desktop filters');
}finally{await browser.close();}
