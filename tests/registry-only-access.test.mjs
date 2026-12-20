import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import {NextRequest,NextResponse} from "next/server.js";

const source=readFileSync("src/middleware.ts","utf8");
const out=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const exports={};
const deps={NextResponse,isVulnerabilityProbe:()=>false,isAppHotelDirectory:()=>false,readPublicEdgeCache:async()=>null};
new Function("exports","require",out.outputText)(exports,()=>deps);
const run=(path,method="GET")=>exports.middleware(new NextRequest("https://example.invalid"+path,{method}));

test("estate entry points forward only search filters to the registry",async()=>{
 for(const method of ["GET","HEAD"]){
  const home=await run("/real-estate?city=Thane&plan=paid",method);
  assert.equal(home.status,200);
  assert.equal(home.headers.get("x-middleware-rewrite"),"https://example.invalid/real-estate/registry?q=Thane");
  assert.equal(home.headers.get("location"),null);
 }
 for(const path of ["/real-estate/claim-project","/real-estate/worldwide","/real-estate/tools","/real-estate/project-slug","/app/property","/app/property/list"]){
  const response=await run(path+"?district=Thane&plan=paid");
  assert.equal(response.status,303);
  assert.equal(response.headers.get("location"),"https://example.invalid/real-estate/registry?district=Thane");
 }
 for(const path of ["/real-estate/registry?q=Thane","/api/real-estate/registry-preview","/travel","/tender"]){
  assert.equal((await run(path)).headers.get("x-middleware-next"),"1");
 }
});
test("property sales, claims, exports and other registries are inaccessible",async()=>{
 for(const path of ["/api/property/lead","/api/property-claims","/api/property-claims/media","/api/property-media/42","/api/real-estate/global-registry","/api/real-estate/enquiries","/api/admin/property-revenue","/api/%70roperty/lead"]){
  for(const method of ["GET","POST","PATCH"]){
   const response=await run(path,method);
   assert.equal(response.status,404);
   assert.match(response.headers.get("cache-control"),/no-store/);
  }
 }
 assert.equal((await run("/api/real-estate/registry-preview","POST")).status,404);
});
