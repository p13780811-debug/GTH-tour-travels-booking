import test from "node:test";
import assert from "node:assert/strict";
import {selectStaticShell,serveStaticShell,canonicalReadRedirect} from "../scripts/cloudflare-shell-routing.mjs";
const now=1000,shells={"/tickets":{path:"/__gth_static_shells/tickets.gth-html",expiresAt:null},"/stadiums/wankhede-stadium":{path:"/__gth_static_shells/stadium.gth-html",expiresAt:2000}};
const req=(path,init)=>new Request("https://preview.example.com"+path,init);
test("static shell route cannot intercept authentication, RSC, writes or expired ISR",()=>{
 assert.equal(selectStaticShell(req("/tickets?q=Mumbai"),shells,now),shells["/tickets"].path);
 assert.equal(selectStaticShell(req("/stadiums/wankhede-stadium"),shells,2000),null);
 for(const r of [req("/tickets?unknown=1"),req("/tickets?q=Mumbai&q=Delhi"),req("/tickets",{method:"POST"}),req("/tickets",{headers:{RSC:"1"}}),req("/tickets",{headers:{Cookie:"session=private"}}),req("/tickets",{headers:{Authorization:"Bearer private"}}),req("/admin"),new Request("https://gthproglobal.com/tickets")])assert.equal(selectStaticShell(r,shells,now),null);
});
test("static shell streams HTML with security headers and does not forward visitor credentials",async()=>{
 const assets={fetch:async r=>{assert.equal(new URL(r.url).pathname,shells["/tickets"].path);assert.equal(r.headers.has("authorization"),false);return new Response("<html>test</html>",{headers:{"X-Robots-Tag":"noindex","Content-Type":"application/octet-stream"}})}};
 const result=await serveStaticShell(req("/tickets"),assets,shells);
 assert.equal(await result.text(),"<html>test</html>");
 assert.match(result.headers.get("content-type"),/text\/html/);
 assert.equal(result.headers.get("x-frame-options"),"DENY");
 assert.equal(result.headers.get("x-gth-static-shell"),"build");
});

test("canonical redirect preserves exact path and query, fixed host, original method safety",()=>{
 const result=canonicalReadRedirect(new Request("https://gthproglobal.com//evil.example/path?city=Kolkata"));
 assert.equal(result.status,308);
 assert.equal(new URL(result.headers.get("location")).origin,"https://www.gthproglobal.com");
 assert.equal(new URL(result.headers.get("location")).pathname,"//evil.example/path");
 assert.equal(new URL(result.headers.get("location")).searchParams.get("city"),"Kolkata");
 assert.match(result.headers.get("cache-control"),/no-store/);
 assert.equal(canonicalReadRedirect(new Request("https://gthproglobal.com/api/private",{method:"POST"})),null);
 assert.equal(canonicalReadRedirect(new Request("https://www.gthproglobal.com/hotels")),null);
 assert.equal(canonicalReadRedirect(new Request("https://preview.example.com/")),null);
});

test("anonymous app hotel booking shell is private/no-store and never intercepts query, credentials or RSC",async()=>{
 const map={"/app/hotels":{path:"/__gth_static_shells/app__hotels.gth-html",expiresAt:null}};
 assert.equal(selectStaticShell(req("/app/hotels"),map),map["/app/hotels"].path);
 for(const r of [req("/app/hotels?directory=1"),req("/app/hotels?view=directory"),req("/app/hotels?city=Tokyo&country=JP"),req("/app/hotels",{headers:{cookie:"session=test"}}),req("/app/hotels",{headers:{rsc:"1"}})])assert.equal(selectStaticShell(r,map),null);
 const response=await serveStaticShell(req("/app/hotels"),{fetch:async()=>new Response("<html>booking shell</html>")},map);
 assert.equal(response.headers.get("cache-control"),"private, no-store");
});

test("hotel shell diagnostics distinguish credential bypass, missing assets and genuine delivery",async()=>{
 const map={"/app/hotels":{path:"/__gth_static_shells/app__hotels.gth-html",expiresAt:null}};
 let outcome,reads=0;
 const report=value=>{outcome=value;};
 const assets={fetch:async()=>{reads++;return new Response("<html>booking</html>");}};
 assert.equal(await serveStaticShell(req("/app/hotels",{headers:{cookie:"session=private"}}),assets,map,report),null);
 assert.equal(outcome,"credentials");assert.equal(reads,0);
 assert.equal(await serveStaticShell(req("/app/hotels"),null,map,report),null);assert.equal(outcome,"binding-missing");
 assert.equal(await serveStaticShell(req("/app/hotels"),{fetch:async()=>new Response(null,{status:404})},map,report),null);assert.equal(outcome,"asset-404");
 const response=await serveStaticShell(req("/app/hotels"),assets,map,report);
 assert.equal(outcome,"served");assert.equal(response.headers.get("x-gth-static-shell"),"build");
});

test("Access-only staging can serve reviewed build shells, but mixed credentials and private paths bypass",async()=>{
 const env={GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"preview"};
 const origin="https://gth-pro-preview-20261126.p13780811.workers.dev";
 const headers={"CF-Access-Jwt-Assertion":"fixture.jwt.value",Cookie:"CF_Authorization=fixture.jwt.value"};
 const make=(path,h=headers)=>new Request(origin+path,{headers:h});
 assert.equal(selectStaticShell(make("/tickets"),shells,now,env),shells["/tickets"].path);
 const response=await serveStaticShell(make("/tickets"),{fetch:async r=>{assert.equal(r.headers.has("cookie"),false);assert.equal(r.headers.has("cf-access-jwt-assertion"),false);return new Response("<html>preview</html>");}},shells,()=>{},env);
 assert.equal(response.headers.get("cache-control"),"private, no-store");
 for(const h of [{Cookie:headers.Cookie},{...headers,Cookie:headers.Cookie+"; session=private"},{...headers,Authorization:"Bearer private"},{...headers,RSC:"1"},{...headers,Cookie:"CF_Authorization=mismatch"}])assert.equal(selectStaticShell(make("/tickets",h),shells,now,env),null);
 for(const path of ["/admin","/owners","/api/admin","/real-estate/workspace","/tickets?q=Mumbai"])assert.equal(selectStaticShell(make(path),{...shells,[path]:shells["/tickets"]},now,env),null);
});

test("Access-only public API fast path never strips mixed app credentials or private paths",async()=>{
 const {previewAnonymousRead}=await import("../scripts/cloudflare-preview-public.mjs");
 const env={GTH_CLOUDFLARE_INGRESS:"1",VERCEL_ENV:"preview"};
 const origin="https://gth-pro-preview-20261126.p13780811.workers.dev";
 const headers={"CF-Access-Jwt-Assertion":"fixture.jwt.value",Cookie:"CF_Authorization=fixture.jwt.value","CF-Access-Client-Secret":"fixture-only"};
 const make=(path,h=headers)=>new Request(origin+path,{headers:h});
 for(const path of ["/api/real-estate/registry-preview?q=Mumbai","/api/stadiums/concierge?venue=wankhede-stadium","/api/mobility/cities?q=Mumbai","/api/mobility/traffic?city=mumbai"]){
  const r=previewAnonymousRead(make(path),env);assert.ok(r);assert.equal(r.url,origin+path);
  assert.equal(r.headers.has("cookie"),false);assert.equal(r.headers.has("cf-access-jwt-assertion"),false);assert.equal(r.headers.has("cf-access-client-secret"),false);
 }
 for(const path of ["/api/tender?scope=world&country=IN","/api/admin","/api/real-estate/workspace","/api/hotels/booking","/api/deals"])assert.equal(previewAnonymousRead(make(path),env),null);
 const path="/api/real-estate/registry-preview?q=Mumbai";
 for(const h of [{Cookie:headers.Cookie},{...headers,Cookie:headers.Cookie+"; session=private"},{...headers,Cookie:"CF_Authorization=mismatch"},{...headers,Authorization:"Bearer private"},{...headers,RSC:"1"},{...headers,Range:"bytes=0-10"}])assert.equal(previewAnonymousRead(make(path,h),env),null);
 assert.equal(previewAnonymousRead(make(path),{...env,VERCEL_ENV:"production"}),null);
 assert.equal(previewAnonymousRead(new Request("https://www.gthproglobal.com"+path,{headers}),env),null);
});
