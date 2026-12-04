import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";

// Exercise the actual reader, circuit/deadline guard, API and page wiring.
// The clock, abort event, network response and Next cache are deterministic.
const start=Date.parse("2026-12-04T12:00:00.000Z");
const params={scope:"world",country:"IN",lang:"en"};
const secretDiagnostic="upstream exception payload must stay private";
const input=()=>new Request("https://gth.test/api/tender?"+new URLSearchParams(params));
function fixture(){
 let now=start, mode="healthy", serveSnapshot=false, reads=0;
 const pending=[];
 const records=[
  {id:"edb636b8-1c11-4e70-b0aa-ff38d965c777",title:"Confirmed active reference",deadline_at:new Date(start+3600000).toISOString()},
  {id:"edb636b8-1c11-4e70-b0aa-ff38d965c778",title:"Expired reference",deadline_at:new Date(start+120000).toISOString()},
 ];
 const date=class extends Date{static now(){return now;}};
 const clockGlobals={Date:date};
 const noDB={createClient(){throw Error("Unexpected live database access");}};
 const parser=loadTenderTs("src/lib/tender/catalog.ts",{"@supabase/supabase-js":noDB});
 const catalogue={...parser,
  searchPublicTenders(_filters,signal){
   reads++;
   assert.ok(signal instanceof AbortSignal);
   if(mode==="healthy"||mode==="empty"){
    const items=mode==="empty"?[]:records.map(row=>({...row}));
    return Promise.resolve({ok:true,items,total:items.length,page:1,size:12});
   }
   if(mode==="unavailable")return Promise.resolve({ok:false,status:503,error:secretDiagnostic});
   return new Promise((_,reject)=>{
    signal.addEventListener("abort",()=>reject(Error(secretDiagnostic)),{once:true});
    pending.push(signal);
   });
  },
  getTenderDiscoveryStats:async()=>({sectors:{works:1,goods:0,services:0,consultancy:0,other:0},closingSoon7:1,latestImportedAt:null})
 };
 const caches={unstable_cache(fn,_key,options){
  const saved=new Map();
  return async(...args)=>{
   const key=JSON.stringify(args);
   const hit=saved.get(key);
   if(hit&&(serveSnapshot||now-hit.time<options.revalidate*1000))return hit.value;
   const value=await fn(...args);saved.set(key,{time:now,value});return value;
  };
 }};
 const controllers=new Map();
 const abortSignal={
  timeout(ms){
   assert.equal(ms,5000,"fixture exercises the current bounded public reader");
   const controller=new AbortController();
   controllers.set(controller.signal,controller);
   return controller.signal;
  },
  any:AbortSignal.any.bind(AbortSignal)
 };
 const shield=loadTenderTs("src/lib/supabase/public-read-shield.ts",{"server-only":{}},{...clockGlobals,AbortSignal:abortSignal});
 const reader=loadTenderTs("src/lib/tender/public-reader.ts",{
  "server-only":{},"next/cache":caches,"./catalog":catalogue,
  "./read-budget":{reserveTenderRefresh:async()=>{if(mode==="quota")throw {status:429};}},
  "@/lib/supabase/public-read-shield":shield,
 },clockGlobals);
 const localization={
  COUNTRY_CODES:new Set(["IN"]),resolveTenderAudience:async()=>({country:"IN",language:"en",nearby:[]}),
  nearbyCountries:()=>[],countryLabel:code=>code,dateLabel:iso=>iso
 };
 const api=loadTenderTs("src/app/api/tender/route.ts",{
  "@/lib/tender/public-reader":reader,"@/lib/tender/catalog":parser,
  "@/lib/tender/localization":localization,"next/server":{NextResponse:{json:Response.json.bind(Response)}}
 });
 const markup=(type,props)=>({type,props});
 const node=()=>null;
 const Card=()=>null;
 const ui=loadTenderTs("src/app/tender/page.tsx",{
  "react/jsx-runtime":{jsx:markup,jsxs:markup,Fragment:"fragment"},
  "next/image":node,"next/link":"a",
  "lucide-react":Object.fromEntries(["ArrowRight","ArrowUpRight","Building2","ClipboardCheck","FileSearch","Globe2","Plane","Search","ShieldCheck"].map(name=>[name,node])),
  "@/lib/destinations/visual-media":{MODULE_HEROES:{tenders:{image:"/fixture.webp"}}},
  "@/lib/tender/public-reader":reader,"@/lib/tender/catalog":parser,"@/lib/tender/localization":localization,
  "@/lib/tender/i18n":{LANG_OPTIONS:[],tenderText:()=>label=>label},
  "@/lib/tender/urls":{tenderFilterHref:()=>"/tender"},
  "@/components/tender/TenderMarketplacePanels":{TenderMarketOverview:node,TenderMarketCard:Card},
  "@/components/tender/TenderDiscoveryActions":{TenderWorkspaceToolbar:node},
  "@/components/tender/BidReadinessReport":node
 },clockGlobals);
 return {mode:v=>mode=v,advance:ms=>now+=ms,serveSnapshot:v=>serveSnapshot=v,
  api,ui:()=>ui.default({searchParams:Promise.resolve(params)}),Card,reads:()=>reads,
  async expireInFlight(){
   for(let i=0;i<24&&!pending.length;i++)await Promise.resolve();
   const signal=pending.shift();
   assert.ok(signal,"fixture entered a live read");
   controllers.get(signal).abort();
   assert.equal(signal.aborted,true);
  }
 };
}
function elements(value){
 if(Array.isArray(value))return value.flatMap(elements);
 if(!value||typeof value!=="object")return [];
 return [value,...elements(value.props?.children)];
}
function pageText(value){
 if(Array.isArray(value))return value.map(pageText).join(" ");
 if(typeof value==="string")return value;
 return value&&typeof value==="object"?pageText(value.props?.children):"";
}

test("bounded deadline returns explicit private-safe 503, not an empty result, and a new request can recover",async()=>{
 const f=fixture();f.mode("timeout");
 const failed=f.api.GET(input());await f.expireInFlight();
 const reply=await failed;
 const body=await reply.json();
 assert.equal(reply.status,503);
 assert.match(reply.headers.get("cache-control"),/no-store/);
 assert.equal(body.error,"Tender catalog temporarily unavailable");
 assert.equal("items" in body,false);
 assert.doesNotMatch(JSON.stringify(body),/exception payload/);
 assert.equal(f.reads(),1);
 f.mode("healthy");
 const recovered=await f.api.GET(input());
 assert.equal(recovered.status,200);
 assert.equal((await recovered.json()).items.length,2);
 assert.equal(f.reads(),2);
});

test("actual page labels cached notices during timeout, excludes expired rows and forbids public HTML caching",async()=>{
 const f=fixture();
 const warm=await f.ui();
 assert.ok(warm.props["data-gth-public-tender-until"]>start);
 f.advance(6*60000);f.serveSnapshot(true);f.mode("timeout");
 const awaiting=f.ui();await f.expireInFlight();
 const stale=await awaiting;
 assert.match(pageText(stale),/Showing recently cached, source-backed notices while the catalogue refresh is unavailable/);
 assert.equal(stale.props["data-gth-public-tender-until"],undefined);
 assert.deepEqual(elements(stale).filter(node=>node.type===f.Card).map(node=>node.props.tender.title),["Confirmed active reference"]);
 f.advance(10*60000);f.mode("unavailable");
 const old=await f.ui();
 assert.doesNotMatch(pageText(old),/Showing recently cached/);
 assert.equal(elements(old).filter(node=>node.type===f.Card).length,0);
 assert.equal(old.props["data-gth-public-tender-until"],undefined);
 assert.match(pageText(old),/catalogue recovers/);
});

test("outage retains search retry and official alternatives, while healthy empty keeps distinct copy",async()=>{
 const f=fixture();f.mode("unavailable");
 const unavailable=await f.ui();
 const get=(value,predicate)=>elements(value).find(predicate);
 const form=get(unavailable,node=>node.type==="form"&&node.props.action==="/tender");
 assert.ok(form,"search remains usable during outage");
 assert.equal(form.props.method,"GET");
 assert.ok(get(form,node=>node.type==="button"&&node.props.type==="submit"));
 assert.ok(get(unavailable,node=>node.type==="nav"&&node.props["aria-label"]==="Official tender source alternatives"));
 assert.doesNotMatch(pageText(unavailable),/exception payload/);
 assert.doesNotMatch(pageText(unavailable),/noResultsInfo/);
 f.mode("empty");
 const empty=await f.ui();
 assert.match(pageText(empty),/noResultsInfo/);
 assert.doesNotMatch(pageText(empty),/catalogue recovers/);
 assert.equal(empty.props["data-gth-public-tender-until"],undefined);
});

test("shared quota is not retried internally and keeps the API Retry-After contract",async()=>{
 const f=fixture();f.mode("quota");
 const reply=await f.api.GET(input());
 assert.equal(reply.status,429);
 assert.equal(reply.headers.get("retry-after"),"60");
 assert.match(reply.headers.get("cache-control"),/no-store/);
 assert.equal(f.reads(),0);
});
