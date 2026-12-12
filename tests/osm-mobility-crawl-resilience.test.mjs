import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
function load(path,deps,globals={}){
 const mod={exports:{}};
 const code=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,URL,URLSearchParams,Response,Request,AbortSignal,Date,console,process:{env:{}},require:n=>Object.hasOwn(deps,n)?deps[n]:{},...globals});
 return mod.exports;
}
const notFound=()=>{throw Object.assign(Error("not found"),{status:404})};
const jsx=(type,props)=>({type,props});
const site={isPublicLaunch:()=>true,siteUrl:p=>p,safeStructuredData:JSON.stringify};
const base={"react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"fragment"},"next/navigation":{notFound,permanentRedirect:()=>{throw Error("unexpected redirect")}},"next/link":{default:"link"},"@/lib/seo/site":site};
test("OSM detail metadata and page return honest fallback for rejected timeout/429/malformed reads; missing is 404",async()=>{
 const osm=load("src/lib/travel/osm-place.ts",{"./cruise-provider-search":{GETYOURGUIDE_PARTNER_ID:"fixture"}});
 for(const reason of ["TimeoutError","429","malformed"]){
  let bypass=0;
  const page=load("src/app/(mapped-places)/attractions/osm/[id]/page.tsx",{...base,"next/cache":{unstable_noStore:()=>bypass++},"@/lib/travel/osm-place-reader":{getOsmPlace:async id=>{if(!osm.osmSourceId(id))return null;throw Error(reason);}},"@/lib/travel/osm-place":osm});
  for(const id of ["way-1384351999","node-9295500322","relation-16464547"]){
   const props={params:Promise.resolve({id})};
   assert.equal((await page.generateMetadata(props)).robots.index,false);
   assert.match(JSON.stringify(await page.default(props)),/temporarily unavailable/);
  }
  assert.equal(bypass,6);
  await assert.rejects(page.default({params:Promise.resolve({id:"node-0"})}),{status:404});
 }
 const missing=load("src/app/(mapped-places)/attractions/osm/[id]/page.tsx",{...base,"@/lib/travel/osm-place-reader":{getOsmPlace:async()=>null}});
 await assert.rejects(missing.default({params:Promise.resolve({id:"node-123"})}),{status:404});
});
test("mobility page degrades on unavailable catalog without pretending unknown city exists; invalid and missing 404",async()=>{
 for(const reason of ["timeout","429","malformed"]){
  let bypass=0;
  const page=load("src/app/mobility/[city]/page.tsx",{...base,"next/cache":{unstable_noStore:()=>bypass++},"@/lib/mobility/catalog":{getMobilityLookup:async slug=>{if(slug==="invalid--slug"||slug==="missing-city")return {city:null,unavailable:false};throw Error(reason);}}});
  for(const city of ["salekhard-ru","tran-van-thoi-vn","verneuil-sur-seine-fr"]){
   const props={params:Promise.resolve({city})};
   assert.equal((await page.generateMetadata(props)).robots.index,false);
   assert.match(JSON.stringify(await page.default(props)),/temporarily unavailable/);
  }
  assert.equal(bypass,6);
  for(const city of ["invalid--slug","missing-city"])await assert.rejects(page.default({params:Promise.resolve({city})}),{status:404});
 }
});
test("map route uses one 2800ms shared deadline and returns no-store 200 for timeout/429/malformed, 404 for unknown",async()=>{
 for(const reason of ["timeout","429","malformed"]){
  let signal,count=0;const deadlines=[];
  const city={slug:"salekhard-ru",countryCode:"RU",name:"Salekhard",country:"Russia"};
  const deps={"next/cache":{unstable_cache:fn=>fn},"@supabase/supabase-js":{createClient:()=>({rpc:()=>({abortSignal:async s=>{assert.equal(s,signal);return {data:true,error:null};}})})},"@/lib/mobility/catalog":{getMobilityLookup:async slug=>({city:slug===city.slug?city:null,unavailable:false})},"@/lib/mobility/osm":{mobilityOverpassQuery:()=> "fixture",validatedMumbaiSnapshot:()=>null,reviewedMapCentre:()=>null,parseMobilityMap:()=>null},"@/lib/mobility/mumbai-osm-snapshot.json":{default:{}}};
  const api=load("src/app/api/mobility/map/route.ts",deps,{process:{env:{NEXT_PUBLIC_SUPABASE_URL:"fixture",SUPABASE_SERVICE_ROLE_KEY:"fixture"}},AbortSignal:{timeout:ms=>{deadlines.push(ms);signal={aborted:false};return signal;}},fetch:async(_url,opts)=>{assert.equal(opts.signal,signal);count++;if(reason==="timeout"){signal.aborted=true;throw Error("timeout");}return reason==="429"?new Response("",{status:429}):new Response("{broken");}});
  const req=slug=>new Request("https://example.test/api/mobility/map?city="+slug);
  const result=await api.GET(req(city.slug));assert.equal(result.status,200);assert.equal((await result.json()).state,"unavailable");assert.equal(result.headers.get("cache-control"),"no-store");assert.deepEqual(deadlines,[2800]);assert.equal(count,reason==="timeout"?1:2);
  assert.equal((await api.GET(req("invalid--slug"))).status,404);
 }
});
