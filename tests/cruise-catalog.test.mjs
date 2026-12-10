import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function load(path,imports={}){const mod={exports:{}};vm.runInNewContext(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{module:mod,exports:mod.exports,URL,URLSearchParams,Response,require:n=>{if(n in imports)return imports[n];throw Error(n);}});return mod.exports;}
const media=JSON.parse(readFileSync('src/data/cruise-media.json','utf8'));
const catalog=load('src/lib/travel/cruises.ts',{'@/data/cruise-media.json':{default:media}});
const {GET}=load('src/app/go/cruises/[slug]/route.ts',{'@/lib/travel/cruises':catalog,'next/server':{NextResponse:{json:(v,i)=>Response.json(v,i),redirect:(v,s)=>new Response(null,{status:s,headers:{location:v}})}}});
test('every displayed cruise opens its exact product through the existing Klook campaign',async()=>{
 assert.equal(catalog.cruises.length,7);
 const ids=new Set();
 for(const item of catalog.cruises){
  assert.ok(!ids.has(item.slug));ids.add(item.slug);
  const r=await GET(new Request('https://www.gthproglobal.com/go/cruises/'+item.slug),{params:Promise.resolve({slug:item.slug})});
  assert.equal(r.status,302);assert.equal(r.headers.get('cache-control'),'no-store');
  const tracked=new URL(r.headers.get('location'));assert.deepEqual([tracked.protocol,tracked.host],['https:','tp.media']);
  for(const [k,v] of Object.entries({campaign_id:'137',marker:'417668',p:'4110',trs:'504342'}))assert.equal(tracked.searchParams.get(k),v);
  assert.equal(tracked.searchParams.get('u'),item.sourceUrl);
  assert.match(new URL(item.sourceUrl).pathname,/\/activity\/[1-9]\d*-/);
  assert.ok(!('price' in item)&&!('rating' in item)&&!('available' in item));
 }
});
test('cruise redirects reject unknown products and supplied redirect overrides',async()=>{
 for(const [slug,query] of [['missing',''],['disney-adventure-3-nights','?url=https://evil.example'],['singapore-river-cruise','?u=https://evil.example'],['..','']]){
  const r=await GET(new Request('https://www.gthproglobal.com/go/cruises/'+slug+query),{params:Promise.resolve({slug})});assert.equal(r.status,404);assert.equal(r.headers.get('location'),null);
 }
});
test('destination and cruise-type filtering preserves the actual collection',()=>{
 assert.equal(catalog.filterCruises('Singapore','holiday').length,3);
 assert.equal(catalog.filterCruises('dubai','dining')[0].slug,'dubai-marina-dinner');
 assert.equal(catalog.filterCruises('Hong Kong','sightseeing')[0].slug,'aqua-luna-harbour');
 assert.equal(catalog.filterCruises('Mumbai','').length,0);
});

test('every statically generated app service, including cruises, has a renderable gateway',async()=>{
 const dashboard=load('src/lib/mobile/app-dashboard.ts');
 const element=(type,props)=>({type,props});
 const gateway=load('src/app/app/services/[id]/page.tsx',{
  'react/jsx-runtime':{jsx:element,jsxs:element,Fragment:'fragment'},
  'next/link':{default:'link'},'next/navigation':{notFound:()=>{throw Error('not found');}},
  'lucide-react':{ArrowLeft:'icon',ArrowUpRight:'icon',ExternalLink:'icon',ShieldCheck:'icon'},
  '@/components/mobile/MobileAppHeader':{default:'header'},
  '@/lib/mobile/home-audience':{appHomeAudience:async()=>({city:'',country:'',source:'unknown'})},'@/components/mobile/AppMatchday':{default:'matchday'},
  '@/lib/travel/stadiums':load('src/lib/travel/stadiums.ts'),
  '@/components/mobile/LuxuryMarketplace':{MarketplaceHero:'marketplace-hero',ModuleHomeHero:'module-hero'},
  '@/lib/destinations/visual-media':load('src/lib/destinations/visual-media.ts',{'./service-visuals':load('src/lib/destinations/service-visuals.ts')}),
  '@/lib/mobile/app-dashboard':dashboard,
  '@/lib/mobile/universal-search':{appServiceWebsiteHref:(_id,href)=>href},
 });
 const params=gateway.generateStaticParams();assert.ok(params.some(p=>p.id==='cruises'));
 for(const p of params)assert.ok(await gateway.default({params:Promise.resolve(p),searchParams:Promise.resolve({})}));
 const matchday=await gateway.default({params:Promise.resolve({id:'stadiums'}),searchParams:Promise.resolve({venue:'wankhede-stadium'})});
 assert.equal(matchday.type,'matchday');assert.equal(matchday.props.initialVenue,'wankhede-stadium');
 for(const venue of ['unknown-venue',['wankhede-stadium','tokyo-dome'],'https://example.com']){
  await assert.rejects(()=>gateway.default({params:Promise.resolve({id:'stadiums'}),searchParams:Promise.resolve({venue})}),/not found/);
 }
});

test('cruise photos have local files and retained commercial-use attribution',()=>{
 for(const photo of Object.values(media)){
  assert.match(photo.path,/^\/images\/cruises\/[a-z-]+\.(?:jpg|png)$/);
  assert.ok(readFileSync('public'+photo.path).length>5000);
  assert.match(photo.sourceUrl,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  assert.match(photo.license,/^CC (?:BY|BY-SA) 4\.0$/);
  assert.ok(photo.author&&photo.alt&&photo.modifications);
 }
});

test('Disney Adventure packages allocate different reviewed originals without losing either photo',()=>{
 const roll=catalog.filterCruises('Singapore','holiday');
 const short=roll.find(c=>c.slug==='disney-adventure-3-nights');
 const long=roll.find(c=>c.slug==='disney-adventure-4-nights');
 assert.ok(short&&long);
 const paths=JSON.parse(readFileSync('src/lib/media/local-asset-index.json','utf8'));
 assert.notEqual(short.photo.sourceUrl,long.photo.sourceUrl);
 assert.notEqual(short.image,long.image);
 assert.match(paths[short.image],/^[a-f0-9]{40}$/);
 assert.match(paths[long.image],/^[a-f0-9]{40}$/);
 assert.notEqual(paths[short.image],paths[long.image]);
 assert.match(long.photo.caption,/Tokyo/);
});
