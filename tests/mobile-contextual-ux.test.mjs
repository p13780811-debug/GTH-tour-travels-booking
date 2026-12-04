import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
const cache=new Map();
let requestHeaders=new Headers();
function load(file){
 const target=path.resolve(file);
 if(cache.has(target))return cache.get(target).exports;
 if(target.endsWith('.json'))return {default:JSON.parse(readFileSync(target,'utf8'))};
 const loadedModule={exports:{}};cache.set(target,loadedModule);
 const require=specifier=>{
  if(specifier==='server-only')return {};
  if(specifier==='next/cache')return {unstable_cache:fn=>fn};
  if(specifier==='next/headers')return {headers:async()=>requestHeaders};
  if(specifier==='@supabase/supabase-js')return {createClient:()=>{throw Error('Unit tests must not read a database');}};
  const raw=specifier.startsWith('@/')?path.resolve('src',specifier.slice(2)):path.resolve(path.dirname(target),specifier);
  const resolved=[raw,raw+'.ts',raw+'.json',path.join(raw,'index.ts')].find(p=>existsSync(p));
  if(!resolved)throw Error('Unexpected unit dependency '+specifier);
  return load(resolved);
 };
 vm.runInNewContext(ts.transpileModule(readFileSync(target,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:loadedModule,exports:loadedModule.exports,require,process:{env:{}},URL,URLSearchParams,Headers,Request,Response,AbortSignal,TextEncoder,TextDecoder,btoa,atob,setTimeout,clearTimeout,fetch:()=>{throw Error('No supplier requests in unit tests');}},{filename:target});
 return loadedModule.exports;
}
const area=load('src/lib/mobile/app-area.ts'),context=load('src/lib/mobile/mission-context.ts'),memory=load('src/lib/mobile/continuation.ts'),mission=load('src/lib/mobile/mission-planning.ts');
const local=(city,country)=>({city,country,source:'ingress'});
const now=Date.parse('2027-01-01T12:00:00Z');

test('The local featured venue changes with exact city and country, not a fixed MCG',()=>{
 assert.equal(area.localVenue(local('Kolkata','IN')).slug,'eden-gardens');
 assert.equal(area.localVenue(local('Mumbai','IN')).slug,'wankhede-stadium');
 assert.equal(area.localVenue(local('Melbourne','AU')).slug,'melbourne-cricket-ground');
 assert.equal(area.localVenue(local('London','GB')).slug,'wembley-stadium');
 assert.equal(area.localVenue(local('London','CA')),undefined);
 assert.equal(area.localVenue(local('','AU')),undefined);
});
test('Unknown and country-only areas do not invent a city mission',()=>{
 assert.equal(context.missionContext(area.UNKNOWN_APP_AREA,'matchday'),null);
 assert.equal(context.missionContext(local('','IN'),'stay'),null);
 assert.equal(area.areaPlace(local('','IN')),null);
});
test('Business and ordinary stay missions do not rank hotels against an unrelated stadium',()=>{
 assert.equal(context.missionContext(local('Kolkata','IN'),'business').venue,'');
 assert.equal(context.missionContext(local('Kolkata','IN'),'stay').venue,'');
 assert.equal(context.missionContext(local('Kolkata','IN'),'matchday').venue,'eden-gardens');
});
test('Unreviewed cities retain a country-scoped search without a guessed photograph or detail slug',()=>{
 const item=area.areaPlace(local('London','CA'));
 assert.equal(item.image,null);
 assert.equal(new URL(item.href,'https://example.test').searchParams.get('country'),'CA');
 assert.ok(!item.href.endsWith('/london'));
});
test('Curated city cards rank the requested city and its country before worldwide ideas',()=>{
 const rows=area.areaDiscoveryPlaces(local('Kolkata','IN'));
 assert.equal(rows[0].name,'Kolkata');
 assert.ok(rows.slice(0,3).every(row=>row.country==='IN'));
 assert.ok(rows.every(row=>row.href.startsWith('/app/')));
});
test('Manual area values retain Unicode names but reject markup and unknown country tokens',()=>{
 assert.equal(area.cleanAppArea('in',' Kolkata ','selected').city,'Kolkata');
 assert.equal(area.cleanAppArea('JP','文京区','selected').city,'文京区');
 assert.equal(area.cleanAppArea('ZZ','Tokyo','selected'),null);
 assert.equal(area.cleanAppArea('JP','<script>','selected'),null);
});
test('Continuation only stores supported read contexts and discards payment and precise-location parameters',()=>{
 const item=memory.continuationForNavigation('/app/hotels','city=Tokyo&country=JP&apiKey=private&latitude=1&checkin=2027-01-02',now);
 assert.equal(item.href,'/app/hotels?city=Tokyo&country=JP');
 assert.match(item.title,/Tokyo/);
 assert.equal(memory.continuationForNavigation('/app/tenders/quote','email=private',now),null);
 assert.equal(memory.continuationForNavigation('/api/travel/go','',now),null);
 assert.equal(memory.continuationForNavigation('/app/property/workspace/private','',now),null);
});
test('A poisoned continuation cannot become an external redirect or private form shortcut',()=>{
 for(const href of ['https://evil.test/','//evil.test/','javascript:alert(1)','/app/tenders/quote','/app/hotels?city=Tokyo&token=private','/app/destinations/tokyo#bad']){
  assert.equal(memory.parseContinuation(JSON.stringify({version:1,href,at:now,title:'Injected'}),now),null,href);
 }
});
test('Continuation is one bounded valid entry with expiry and no trusted stored title',()=>{
 const item=memory.continuationForNavigation('/app/hotels','city=Tokyo&country=JP',now);
 assert.equal(memory.parseContinuation(JSON.stringify({...item,title:'Fake free hotel'}),now).title,'Hotel search · Tokyo');
 assert.equal(memory.parseContinuation(JSON.stringify({...item,at:now-31*86400000}),now),null);
 assert.equal(memory.parseContinuation(JSON.stringify({...item,at:now+86400000}),now),null);
 assert.equal(memory.parseContinuation('x'.repeat(2049),now),null);
});
test('Duplicate area/search values are not silently saved as an arbitrary first selection',()=>{
 const item=memory.continuationForNavigation('/app/hotels','city=Tokyo&city=London&country=JP',now);
 assert.equal(item.href,'/app/hotels?country=JP');
});
const goal=context.missionContext(local('Melbourne','AU'),'matchday');
const hotel=(id,extra={})=>({id,name:'Supplier hotel '+id,city:'Melbourne',country:'AU',address:'Source address',image:null,stars:4,latitude:-37.83,longitude:144.97,...extra});
const response=items=>({available:true,scope:{city:'Melbourne',country:'AU'},nearby:items,items:[],stale:false});
test('Mission hotels require exact response scope; an unrelated city never becomes a nearby option',()=>{
 assert.equal(mission.missionHotels({...response([]),scope:{city:'Sydney',country:'AU'}},goal),null);
 assert.equal(mission.missionHotels({...response([]),scope:{city:'Melbourne',country:'US'}},goal),null);
 assert.equal(mission.missionHotels({...response([]),available:false},goal),null);
});
test('Mission hotel counts only include unique same-city/country source records',()=>{
 const parsed=mission.missionHotels(response([hotel('one'),hotel('one'),hotel('wrong-city',{city:'Sydney'}),hotel('wrong-country',{country:'US'}),hotel('invalid id')]),goal);
 assert.equal(parsed.items.length,1);
 assert.equal(parsed.items[0].profile.id,'one');
});
test('Nearest preview is ranked by valid coordinates and a bounded straight-line distance',()=>{
 const parsed=mission.missionHotels(response([hotel('far'),hotel('near',{latitude:-37.8205,longitude:144.9835}),hotel('bad-point',{latitude:0,longitude:0})]),goal);
 assert.equal(parsed.items[0].profile.id,'near');
 assert.ok(parsed.items[0].distanceKm>0&&parsed.items[0].distanceKm<0.1);
 assert.equal(parsed.items[2].distanceKm,null);
});
test('Missing coordinates, invalid star ratings and unsafe photos never manufacture a distance, rating or image',()=>{
 const parsed=mission.missionHotels(response([hotel('one',{latitude:null,longitude:null,stars:8,image:'javascript:bad()'})]),goal);
 assert.equal(parsed.items[0].distanceKm,null);
 assert.equal(parsed.items[0].profile.stars,null);
 assert.equal(parsed.items[0].profile.image,null);
});
test('Hotel-only missions support a real city without inventing an airport or mandatory flight',()=>{
 const goal=context.missionContext(local('Digha','IN'),'stay');
 const built=mission.buildMission(goal,{origin:'',start:'2027-02-10',end:'2027-02-12',adults:'2',rooms:'1'},'INR','',new Date(now));
 assert.equal(built.ok,true);
 assert.equal(built.plan.city,'Digha');
 assert.equal(built.plan.legs.some(row=>row.id==='flight'),false);
 assert.equal(built.plan.nights,2);
});
test('Mission dates, occupancy and currency reuse existing strict booking validation',()=>{
 for(const patch of [{start:'2026-01-01'},{end:'2027-02-09'},{adults:'99'},{rooms:'0'}]){
  const result=mission.buildMission(goal,{origin:'',start:'2027-02-10',end:'2027-02-12',adults:'2',rooms:'1',...patch},'INR','',new Date(now));
  assert.equal(result.ok,false,JSON.stringify(patch));
 }
 assert.equal(mission.buildMission(goal,{origin:'',start:'2027-02-10',end:'2027-02-12',adults:'2',rooms:'1'},'BAD','',new Date(now)).ok,false);
});
test('Source hotel ID, dates, selected currency and room occupancy survive the mission handoff',()=>{
 const built=mission.buildMission(goal,{origin:'',start:'2027-02-10',end:'2027-02-12',adults:'2',rooms:'2'},'USD','',new Date(now));
 assert.equal(built.ok,true);
 const link=new URL(mission.missionHotelHref(hotel('supplier-123'),built.plan));
 assert.equal(link.hostname,'hotel.gthproglobal.com');
 assert.match(link.pathname,/supplier-123/);
 assert.equal(link.searchParams.get('checkin'),'2027-02-10');
 assert.equal(link.searchParams.get('checkout'),'2027-02-12');
 assert.equal(link.searchParams.get('currency'),'USD');
 assert.equal(JSON.parse(atob(link.searchParams.get('occupancies'))).length,2);
 assert.equal(link.searchParams.has('apiKey'),false);
});

const drafts=load('src/lib/mobile/mission-draft.ts');
const draft={version:1,country:'AU',city:'Melbourne',purpose:'matchday',dates:{origin:'BOM',start:'2027-02-10',end:'2027-02-12',adults:'2',rooms:'1'},destination:'MEL',at:now};
test('Mission continuation has a validated same-app city context and no arbitrary query data',()=>{
 const entry=memory.continuationForNavigation('/app','country=AU&city=Melbourne&mission=matchday&token=private',now);
 assert.equal(entry.href,'/app?country=AU&city=Melbourne&mission=matchday');
 assert.equal(memory.parseContinuation(JSON.stringify(entry),now).title,'Matchday plan · Melbourne');
 assert.equal(memory.continuationForNavigation('/app','country=AU&city=Melbourne&mission=evil',now),null);
 assert.equal(memory.continuationForNavigation('/app','country=AU&mission=matchday',now),null);
});
test('Trip memory restores only the exact selected city/country/purpose and whitelisted traveller fields',()=>{
 const parsed=drafts.parseMissionDraft(JSON.stringify({...draft,apiKey:'private',price:8400,hotelId:'unverified'}),goal,now);
 assert.deepEqual(Object.keys(parsed).sort(),['at','city','country','dates','destination','purpose','version']);
 assert.equal(parsed.dates.start,'2027-02-10');
 assert.equal(drafts.parseMissionDraft(JSON.stringify({...draft,country:'IN'}),goal,now),null);
 assert.equal(drafts.parseMissionDraft(JSON.stringify({...draft,purpose:'business'}),goal,now),null);
});
test('Trip memory rejects impossible dates, stale entries, unsafe airports and array coercion',()=>{
 for(const value of [{...draft,dates:{...draft.dates,start:'2027-02-30'}},{...draft,at:now-31*86400000},{...draft,dates:{...draft.dates,origin:'https://evil.test'}},{...draft,dates:{...draft.dates,adults:['2']}}])assert.equal(drafts.parseMissionDraft(JSON.stringify(value),goal,now),null);
 assert.equal(drafts.parseMissionDraft(JSON.stringify(draft),goal,Date.parse('2027-03-01T00:00:00Z')),null);
});
const audience=load('src/lib/mobile/home-audience.ts');
test('Home reuses canonical ingress city/country without a geocoding request',async()=>{
 requestHeaders=new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'Kolkata'});
 const result=await audience.appHomeAudience();
 assert.equal(result.country,'IN');assert.equal(result.city,'Kolkata');assert.equal(result.source,'ingress');
});
test('Explicit area wins over ingress, while an ambiguous or invalid selection never falls back to another city',async()=>{
 requestHeaders=new Headers({'x-vercel-ip-country':'IN','x-vercel-ip-city':'Kolkata'});
 const chosen=await audience.appHomeAudience({country:'JP',city:'Tokyo'});
 assert.equal(chosen.city,'Tokyo');assert.equal(chosen.country,'JP');assert.equal(chosen.source,'selected');
 assert.equal((await audience.appHomeAudience({country:['JP','AU'],city:'Tokyo'})).country,'');
 assert.equal((await audience.appHomeAudience({country:'ZZ',city:'Tokyo'})).city,'');
});
test('A country-only request remains country-only and never picks MCG or a capital',async()=>{
 requestHeaders=new Headers({'x-vercel-ip-country':'AU'});
 const result=await audience.appHomeAudience();assert.equal(result.country,'AU');assert.equal(result.city,'');
 const places=await audience.appHomePlaces(result);assert.ok(places.every(place=>place.country==='AU'));
});
test('An explicit experience budget is remembered as a filter, never as a stored supplier quote',()=>{
 const item=memory.continuationForNavigation('/app','country=IN&city=Kolkata&currency=INR&maxPrice=1500&apiKey=private',now);
 assert.equal(item.href,'/app?country=IN&city=Kolkata&maxPrice=1500&currency=INR');
 assert.match(item.title,/Experience budget/);
 assert.equal(memory.parseContinuation(JSON.stringify(item),now).href,item.href);
 assert.equal(memory.continuationForNavigation('/app','country=IN&city=Kolkata&currency=INR&maxPrice=NaN',now),null);
});

test('Current Cloudflare ingress fields take priority over the legacy provider header aliases',async()=>{
 requestHeaders=new Headers({'cf-ipcountry':'IN','cf-ipcity':'Kolkata','x-vercel-ip-country':'AU','x-vercel-ip-city':'Melbourne'});
 const result=await audience.appHomeAudience();assert.equal(result.country,'IN');assert.equal(result.city,'Kolkata');
});
