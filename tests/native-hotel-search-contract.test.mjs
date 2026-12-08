import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("native search owns selection and default booking; no legacy search iframe or DOM styling",()=>{
 const source=read("src/components/hotel/NativeHotelSearch.tsx"),wrapper=read("src/components/hotel/HotelBookingExperience.tsx");
 assert.match(source,/sdk\.SearchBar\.create\(/);assert.match(source,/initializeNuiteeSdk\(sdk\)/);assert.match(source,/mountNuiteePlacesTransport\(\)/);assert.match(source,/restoreTransport\(\)/);
 assert.doesNotMatch(source,/onSearchClick\s*:|connectNuiteeWidgetTheme|styles\.supplier|MutationObserver|ResizeObserver/);
 assert.match(wrapper,/<NativeHotelSearch/);assert.doesNotMatch(wrapper,/srcDoc|searchDocument|searchFrame|loadSearch|nativeSearch/);
 assert.match(read("src/app/hotels/page.tsx"),/searchPath=\{workspacePath\} directHandoff/);
 assert.match(read("src/app/app/hotels/page.tsx"),/<HotelWorkspace\/>/);
 assert.match(read("src/components/travel/ConnectedTravelWorkspace.tsx"),/<HotelBookingExperience currency=\{draft.currency\} directHandoff \/>/);
 const loader=read("src/components/hotel/nuitee-sdk.ts");
 assert.match(loader,/initialized.has\(sdk\)/);assert.match(loader,/initialized.add\(sdk\)/);
 assert.match(loader,/if\(retry&&script\)/);assert.match(loader,/if\(pending\)/);
 assert.match(read("scripts/qa-hotel-landing.mjs"),/NATIVE_STALE_SDK_RETRY_AND_HANDOFF_FIXTURE_PASS/);
});

// Offline proxy contract tests are deliberately not live supplier acceptance.
test("places gateway preserves verified upstream envelope and rejects malformed or error responses",async()=>{
 const mod={exports:{}};
 let fetches=0,rateChecks=0,upstreamBody,upstreamResponse,simulateTimeout=false,aborted=false;
 const warnings=[],timeouts=[];
 class RequestError extends Error{constructor(message,status){super(message);this.status=status;}}
 const origin=new URL("https:"+"//hotel.gthproglobal.com").origin;
 const modules={
  "@/lib/travel/hotel-whitelabel":{HOTEL_BOOKING_ORIGIN:origin},
  "@/lib/security/rate-limit":{enforceRateLimit:async(_request,scope)=>{assert.equal(scope,"hotel_content");rateChecks++;}},
  "@/lib/security/request":{RequestError,requestError:error=>Response.json({error:error.message},{status:error.status??502,headers:{"Cache-Control":"no-store"}})}
 };
 vm.runInNewContext(ts.transpileModule(read("src/app/api/hotels/places-search/route.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{
  module:mod,exports:mod.exports,require:name=>{assert.ok(Object.hasOwn(modules,name),name);return modules[name];},
  process:{env:{}},URL,Request,Response,TextDecoder,
  console:{warn:(...args)=>warnings.push(args)},
  AbortSignal:{timeout:ms=>{timeouts.push(ms);aborted=false;return {get aborted(){return aborted;}};}},fetch:async(url,options)=>{
   fetches++;assert.equal(url.origin,origin);assert.equal(url.pathname,"/v1/places/search");
   assert.equal(url.searchParams.get("language"),"en");assert.equal(options.credentials,"omit");
   assert.equal(options.redirect,"error");assert.equal(options.cache,"no-store");
   if(simulateTimeout){aborted=true;throw new Error("synthetic transport detail");}
   return upstreamResponse??Response.json(upstreamBody);
  }
 },{timeout:2000});
 const request=query=>new Request(new URL("/api/hotels/places-search?"+query,"https:"+"//example.invalid"));
 upstreamBody={predictions:[{description:"London, UK",place_id:"ChIJdd4hrwug2EcRmSrV3Vo6llI",structured_formatting:{main_text:"London",secondary_text:"UK"}}],status:"OK"};
 let result=await mod.exports.GET(request("query=London&language=en"));
 assert.equal(result.status,200);assert.deepEqual(await result.json(),upstreamBody);
 assert.match(result.headers.get("cache-control"),/s-maxage=3600/);
 for(const bad of [[{name:"London",place_id:"fake"}],{status:"REQUEST_DENIED",predictions:[]},{status:"OK",predictions:[{description:"London"}]}]){
  upstreamBody=bad;result=await mod.exports.GET(request("query=London"));
  assert.equal(result.status,502);assert.equal(result.headers.get("cache-control"),"no-store");
 }
 upstreamBody={predictions:[],status:"ZERO_RESULTS"};result=await mod.exports.GET(request("query=London"));
 assert.equal(result.status,200);assert.deepEqual(await result.json(),upstreamBody);
 result=await mod.exports.GET(request("query=London&query=Tokyo"));assert.equal(result.status,400);
 result=await mod.exports.GET(request("query=London&redirect=example.invalid"));assert.equal(result.status,400);
 assert.equal(fetches,5);assert.equal(rateChecks,5);
 assert.deepEqual(timeouts,[12000,12000,12000,12000,12000]);
 assert.equal(warnings.length,3);
 assert.ok(warnings.every(entry=>entry[0]==="hotel_places_upstream_failure"&&entry[1].phase==="upstream-envelope"));
 upstreamResponse=new Response("private supplier body",{status:503});
 result=await mod.exports.GET(request("query=Dubai"));assert.equal(result.status,502);
 assert.equal(warnings.at(-1)[1].phase,"upstream-status");assert.equal(warnings.at(-1)[1].status,503);
 assert.doesNotMatch(await result.text(),/private supplier body/);
 upstreamResponse=undefined;simulateTimeout=true;
 result=await mod.exports.GET(request("query=Dubai"));assert.equal(result.status,504);
 assert.equal(result.headers.get("cache-control"),"no-store");
 assert.equal(warnings.at(-1)[1].phase,"upstream-timeout");
 assert.doesNotMatch(await result.text(),/synthetic transport detail/);
 assert.equal(fetches,7);assert.equal(rateChecks,7);
 assert.ok(!JSON.stringify(warnings).includes("Dubai"));
});
