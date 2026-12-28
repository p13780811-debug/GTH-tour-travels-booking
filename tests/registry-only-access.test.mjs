import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import {NextRequest,NextResponse} from "next/server.js";

const source=readFileSync("src/middleware.ts","utf8");
const out=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const exports={};
const boundary=await import("../src/lib/real-estate/intake-public-boundary.ts");
const deps={NextResponse,...boundary,isVulnerabilityProbe:()=>false,isAppHotelDirectory:()=>false,readPublicEdgeCache:async()=>null};
new Function("exports","require",out.outputText)(exports,()=>deps);
const run=(path,method="GET")=>exports.middleware(new NextRequest("https://example.invalid"+path,{method}));

test("explorer, research, claims and inventory reach their existing handlers",async()=>{
 for(const path of ["/real-estate","/app/property","/real-estate/post-property","/real-estate/claim-project","/real-estate/tools","/api/property-claims","/api/property-claims/media","/api/property-media/42","/api/real-estate/submissions"]){
  const response=await run(path,path.startsWith("/api/")?"POST":"GET");
  assert.equal(response.headers.get("x-middleware-next"),"1",path);
 }
});
test("paused sales endpoints remain private",async()=>{
 for(const path of ["/api/property/lead","/api/real-estate/enquiries","/api/real-estate/nri-inquiry","/api/admin/property-revenue","/api/property/%6cead/"]){
  const response=await run(path,"POST");
  assert.equal(response.status,404);
  assert.equal(response.headers.get("cache-control"),"private, no-store");
 }
});
test("registry discovery and project details retain attribution without sales prompts",()=>{
 for(const name of ["PropertyDetailClient","RegistryDiscovery","RegistryPhotoProjects","ExplorerCard","ExplorerDialog","PropertyCardPro","ProjectInventory"]){
  const source=readFileSync("src/components/real-estate/"+name+".tsx","utf8");
  assert.doesNotMatch(source,/PropertyLeadActions|EnquiryForm|#enquiry|Request Brochure|Book Site Visit|Request price breakup|Request project details|Request details or a visit|Quick phone enquiry|₹999/i,name);
 }
 for(const name of ["src/app/real-estate/RealEstateExplorer","src/app/real-estate/registry/page","src/components/real-estate/PropertyDetailClient"]){
  const source=readFileSync(name+".tsx","utf8");
  assert.ok(source.includes("askrera.com")&&source.includes("creativecommons.org"),name);
 }
});
test("owners and brokers can submit details and upload claim photos privately",()=>{
 const intake=readFileSync("src/app/real-estate/post-property/page.tsx","utf8");
 const claim=readFileSync("src/app/real-estate/claim-project/page.tsx","utf8");
 const footer=readFileSync("src/components/real-estate/RealEstateFooter.tsx","utf8");
 assert.ok(footer.includes("Property journey")&&footer.includes("/real-estate/post-property"));
 assert.ok(intake.includes('<ListingIntakeAssistant')&&intake.includes('<BulkListingUpload')&&intake.includes('/api/real-estate/submissions'));
 assert.doesNotMatch(intake,/accept="image\/|fetch\("\/api\/upload"/);
 assert.ok(claim.includes('type="file"')&&claim.includes('/api/property-claims')&&claim.includes('/api/property-claims/media'));
 assert.doesNotMatch(claim+intake,/broker_lead_pack|micro_market_spotlight|paid spotlight/i);
});
