import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const file=new URL("../src/app/destinations/[slug]/destination-detail-snapshot.ts",import.meta.url);
const country=new URL("../src/lib/destinations/country.ts",import.meta.url);
const source=readFileSync(file,"utf8").replace('"../../../lib/destinations/country"',JSON.stringify(country.href));
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {readDestinationSnapshot,detailSnapshotKey,TransientDestinationRead,temporaryDestinationResponse}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
const row={id:"abcdef12-3456-7890-abcd-ef1234567890",slug:"london-gb",name:"London",country:"United Kingdom",country_code:"GB",description:"Public description",is_active:true,media_rights_verified:true,source_name:"Public source",source_url:"https://example.com",seo_title:null,seo_description:null};
const found={status:"found",row};
const fail=async()=>{throw new TransientDestinationRead()};
function fixture(){let time=1800000000000;const values=new Map();return {now:()=>time,advance:ms=>{time+=ms},values,store:{match:async key=>values.get(key.url)?.clone(),put:async(key,v)=>values.set(key.url,v.clone()),delete:async key=>values.delete(key.url)}}}
test("warm exact city reads stay available during bounded transient outages",async()=>{
 const f=fixture();let calls=0;
 const get=read=>readDestinationSnapshot(f.store,"london","United Kingdom",read,f.now);
 assert.deepEqual(await get(async()=>{calls++;return found}),found);
 assert.deepEqual(await get(async()=>{calls++;return found}),found);assert.equal(calls,1);
 const at=f.now();f.advance(600001);assert.deepEqual(await get(fail),{...found,snapshotAt:at});
 f.advance(3000000);await assert.rejects(get(fail),TransientDestinationRead);
});
test("country, bare slug and suffix never leak cached identities to another scope",async()=>{
 const f=fixture();await readDestinationSnapshot(f.store,"london","United Kingdom",async()=>found,f.now);
 for(const [slug,country] of [["london","Canada"],["london",""],["london-gb","United Kingdom"]])
  await assert.rejects(readDestinationSnapshot(f.store,slug,country,fail,f.now),TransientDestinationRead);
 assert.equal(detailSnapshotKey("../london","United Kingdom"),null);
 assert.equal(detailSnapshotKey("london","<script>"),null);
});
test("confirmed removal, ambiguous identity and nontransient errors never reuse stale",async()=>{
 const f=fixture(),get=read=>readDestinationSnapshot(f.store,"london","United Kingdom",read,f.now);
 await get(async()=>found);f.advance(600001);
 await assert.rejects(get(async()=>{throw Error("authorization")}),/authorization/);
 assert.deepEqual(await get(async()=>({status:"missing"})),{status:"missing"});assert.equal(f.values.size,0);
 await assert.rejects(get(fail),TransientDestinationRead);
 await get(async()=>found);f.advance(600001);assert.deepEqual(await get(async()=>({status:"ambiguous"})),{status:"ambiguous"});assert.equal(f.values.size,0);
});
test("cache stores projected public fields only and rejects wrong or inactive rows",async()=>{
 const f=fixture(),get=read=>readDestinationSnapshot(f.store,"london","United Kingdom",read,f.now);
 await get(async()=>({status:"found",row:{...row,private_note:"never persist"}}));
 const response=await f.store.match(detailSnapshotKey("london","United Kingdom"));assert.doesNotMatch(await response.text(),/private_note/);
 for(const wrong of [{...row,country:"Canada"},{...row,is_active:false},{...row,slug:"paris-fr"},{...row,country_code:"FR"}]){
  f.advance(600001);await get(async()=>({status:"found",row:wrong}));assert.equal(f.values.size,0);
 }
});
test("only temporary data-plane failures can invoke stale recovery",()=>{
 for(const status of [502,503,504])assert.equal(temporaryDestinationResponse(status,{}),true);
 assert.equal(temporaryDestinationResponse(500,{code:"57014"}),true);
 assert.equal(temporaryDestinationResponse(0,{message:"TypeError: fetch failed"}),true);
 for(const status of [400,401,403,429])assert.equal(temporaryDestinationResponse(status,{code:"57014"}),false);
});
