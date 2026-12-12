import * as sentinelFactory from "../src/lib/router/deepLinkFactory.ts";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function load(path,deps={},extra={}){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../'+path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:mod.exports,module:mod,URL,URLSearchParams,TextDecoder,Uint8Array,AbortSignal,...extra,require:name=>{if(name in deps)return deps[name];throw Error('Unexpected dependency '+name);}},{timeout:2000});return mod.exports;}
const products=load('src/lib/tours/supplier-products.ts',{'../router/deepLinkFactory':sentinelFactory}),discovery=load('src/lib/tours/discovery.ts');
const city={id:123,name:'City',slug:'city',country:'Country'};
const row={id:25,title:'Original audio walk',slug:'original-audio-walk',city:{id:123,slug:'city'},preview:'https://wgt-prod-storage.s3.amazonaws.com/media/store/photo.jpg',price:12.5,currencyCode:'USD',locale:'en',tags:{available:true},type:1};
function harness(handler){const calls=[];const source=load('src/lib/tours/supplier-catalog.ts',{'../router/deepLinkFactory':sentinelFactory,'server-only':{},'next/cache':{unstable_cache:fn=>fn},'./discovery':discovery,'./supplier-products':products},{fetch:async(url,options)=>{calls.push([String(url),options]);return handler(new URL(url));}});return {calls,search:source.getSupplierCatalog,attractions:source.getSupplierAttractions};}
function json(data){return new Response(JSON.stringify({data}),{headers:{'content-type':'application/json'}});}
test('supplier IDs and photo hosts create exact product links without invented tracking',()=>{const value=products.normalizeSupplierProduct(row,city);assert.equal(value.href,'https://wegotrip.com/city-d123/original-audio-walk-p25/');assert.equal(value.image,row.preview);assert.equal(new URL(value.href).search,'');assert.equal(value.price,12.5);});
test('unavailable, wrong-city, malformed identity and stock photos never become cards',()=>{for(const delta of [{id:true},{id:-3},{id:1.5},{slug:'bad/slug'},{city:{id:999,slug:'city'}},{tags:{available:false}},{type:'3'},{locale:'ru'},{preview:'https://images.pexels.com/photo.jpg'},{preview:'https://wgt-prod-storage.s3.amazonaws.com.evil.test/media/a.jpg'},{preview:'https://user:pass@app.wegotrip.com/media/a.jpg'},{preview:'https://app.wegotrip.com/media/a.svg'}])assert.equal(products.normalizeSupplierProduct({...row,...delta},city),null,JSON.stringify(delta));});
test('deduplication preserves distinct identities and suppresses repeated ID/title-city products',()=>{const one=products.normalizeSupplierProduct(row,city);assert.equal(products.uniqueSupplierProducts([one,{...one},{...one,id:26},{...one,id:27,title:'Different walk'}]).length,2);});
test('invalid search fails before any provider request and ambiguity never guesses a city',async()=>{const h=harness(()=>json({results:[{...city,type:'city',available:true},{...city,id:124,type:'city',available:true}]}));assert.equal((await h.search({city:'City),is_public.eq.false'},'/tours')).status,'invalid');assert.equal(h.calls.length,0);assert.equal((await h.search({city:'City'},'/tours')).status,'empty');assert.equal(h.calls.length,1);});
test('catalog keeps city, currency, category and price boundaries while returning only real API products',async()=>{const h=harness(url=>json(url.pathname.endsWith('/search/')?{results:[{...city,type:'city',available:true}]}:{results:[row,{...row,id:26,title:'Ticket',slug:'ticket',type:3},{...row,id:27,city:{id:999,slug:'wrong'}},{...row,id:28,price:500}]}));const tours=await h.search({city:'City',maxPrice:'20',currency:'USD'},'/tours');assert.equal(tours.items.length,1);assert.equal(tours.items[0].id,25);const activities=await h.search({city:'City'},'/activities');assert.equal(activities.items.length,1);assert.equal(activities.items[0].id,26);assert(h.calls.every(([url,options])=>new URL(url).origin==='https://app.wegotrip.com'&&options.redirect==='manual'));assert.equal((await h.search({category:'day-trip'},'/tours')).status,'empty');});
test('provider outages and oversized or non-JSON responses are contained without invented inventory',async()=>{for(const handler of [()=>{throw Error('private backend detail');},()=>new Response('html',{headers:{'content-type':'text/html'}}),()=>new Response('{}',{headers:{'content-type':'application/json','content-length':'2000000'}})]){const h=harness(handler);const value=await h.search({},'/tours');assert.equal(value.status,'unavailable');assert.equal(value.items.length,0);assert(!JSON.stringify(value).includes('private'));}});

test('WeGoTrip admission-only ticket is an activity, not an invented audio tour',()=>{
 const value=products.normalizeSupplierProduct({...row,id:92,type:2,slug:'museum-ticket',title:'Museum admission ticket'},city);
 assert.equal(value.kind,'attraction-ticket');assert.equal(value.admissionOnly,true);
 assert.equal(products.normalizeSupplierProduct({...row,type:4},city),null);
});


test('unfiltered Tours prioritize verified Mumbai, Agra, Jaipur over globally ordered first-page cities',async()=>{
 const india=[
  {id:101,name:'Mumbai',slug:'mumbai',country:'India'},
  {id:102,name:'Agra',slug:'agra',country:'India'},
  {id:103,name:'Jaipur',slug:'jaipur',country:'India'},
 ];
 const international={id:104,name:'Barcelona',slug:'barcelona',country:'Spain'};
 const found=[...india,international];
 const h=harness(url=>{
  if(url.pathname.endsWith('/search/')){
   const needle=url.searchParams.get('query');
   const city=found.find(c=>c.name===needle);
   return json({results:city?[{...city,type:'city',available:true}]:[]});
  }
  if(url.pathname.endsWith('/cities/'))return json({results:[{...international,itemsCount:8}]});
  if(url.pathname.endsWith('/products/popular/')){
   const city=found.find(c=>String(c.id)===url.searchParams.get('city'));
   return json({results:city?[{...row,id:city.id+500,title:'Original '+city.name+' audio tour',
    slug:'original-audio-tour',city:{id:city.id,slug:city.slug}}]:[]});
  }
  throw Error('Unexpected supplier endpoint');
 });
 const out=await h.search({},'/tours');
 assert.equal(out.status,'ready');
 assert.deepEqual(Array.from(out.items,x=>x.city.name),['Mumbai','Agra','Jaipur','Barcelona']);
 assert(h.calls.filter(([url])=>url.includes('/search/')).length===3);
 assert(h.calls.every(([url])=>new URL(url).hostname==='app.wegotrip.com'));
});

test('failed India city lookups do not erase valid international supplier products',async()=>{
 const h=harness(url=>{
  if(url.pathname.endsWith('/search/'))throw Error('Provider city temporarily unavailable');
  if(url.pathname.endsWith('/cities/'))return json({results:[{id:104,name:'Barcelona',slug:'barcelona',country:'Spain',itemsCount:8}]});
  if(url.pathname.endsWith('/products/popular/'))return json({results:[{...row,id:604,
   title:'Barcelona audio walk',slug:'barcelona-audio-walk',city:{id:104,slug:'barcelona'}}]});
  throw Error('Unexpected supplier endpoint');
 });
 const out=await h.search({},'/tours');
 assert.equal(out.status,'ready');
 assert.deepEqual(Array.from(out.items,x=>x.city.name),['Barcelona']);
});

test('destination catalogue refuses same-name suppliers from the wrong country',async()=>{
 const wrong={id:456,name:'City',slug:'city',country:'Other'};
 const h=harness(url=>{
  if(url.pathname.endsWith('/search/'))return json({results:[
    {...city,type:'city',available:true},{...wrong,type:'city',available:true}]});
  if(url.pathname.endsWith('/products/popular/'))return json({results:[{
    ...row,id:25,city:{id:123,slug:'city'}}]});
  throw Error('Unexpected call');
 });
 const exact=await h.search({city:'City'},'/tours','Country');
 assert.equal(exact.status,'ready');
 assert.equal(exact.items.length,1);
 assert.equal(exact.items[0].city.country,'Country');
 const mismatched=await h.search({city:'City'},'/tours','Unknown country');
 assert.equal(mismatched.status,'empty');
 assert.equal(mismatched.items.length,0);
 assert.equal(h.calls.filter(([href])=>href.includes('products/popular')).length,1);
});

test('supplier city attractions are never inferred from another country or forged as exact ticket URLs',async()=>{
 const wrong={id:456,name:'City',slug:'city',country:'Other'};
 const h=harness(url=>{
  if(url.pathname.endsWith('/search/'))return json({results:[
    {...city,type:'city',available:true},{...wrong,type:'city',available:true}]});
  if(url.pathname.endsWith('/attractions/'))return json({results:[
    {id:61,name:'City Museum',itemsCount:4,preview:'https://app.wegotrip.com/media/city.jpg',city:{id:123}},
    {id:62,name:'Wrong city museum',itemsCount:10,preview:'https://app.wegotrip.com/media/city.jpg',city:{id:456}},
    {id:63,name:'Empty venue',itemsCount:0,preview:'https://app.wegotrip.com/media/city.jpg'},
  ]});
  throw Error('Unexpected supplier endpoint');
 });
 const picks=await h.attractions('City','Country');
 assert.equal(picks.length,1);
 assert.equal(picks[0].name,'City Museum');
 assert.equal(picks[0].city.country,'Country');
 assert.equal(picks[0].href,'https://wegotrip.com/city-d123/');
 const wrongCountry=await h.attractions('City','Unrelated country');
 assert.equal(wrongCountry.length,0);
 assert.equal(h.calls.filter(([url])=>url.includes('/attractions/')).length,1);
});

test("arrival tours and tickets share one exact-country lookup and product batch",async()=>{
 const h=harness(url=>json({results:url.pathname.endsWith("/search/")?[{...city,type:"city",available:true}]:[row,{...row,id:26,title:"Ticket",slug:"ticket",type:2}]}));
 assert.equal((await h.search({city:"City"},"arrival")).status,"invalid");
 assert.equal(h.calls.length,0);
 const result=await h.search({city:"City"},"arrival","Country");
 assert.deepEqual(Array.from(result.items,item=>item.kind),["audio-tour","attraction-ticket"]);
 assert.equal(h.calls.length,2);
 assert.equal((await h.search({city:"City"},"arrival","Elsewhere")).items.length,0);
});
