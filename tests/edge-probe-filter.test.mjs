import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {isVulnerabilityProbe,probeNotFound} from "../src/lib/security/probe-path.ts";
test("known scan paths return 404 before framework or cache routing",async()=>{
 for(const path of ["/.env","/.ENV.production","/a/.git/config","/%2egit/HEAD","/%252eenv.local","/debug-endpoints","/secret-files/test","/source-control/.git","/api/debug/config","/actuator/env","/credentials.json","/foo/%5c.git/HEAD"]){
  assert.equal(isVulnerabilityProbe(path),true,path);
  const r=probeNotFound("GET");assert.equal(r.status,404);assert.equal(await r.text(),"Not Found");assert.equal(r.headers.get("Cache-Control"),"no-store");
 }
 assert.equal(await probeNotFound("HEAD").text(),"");
 const worker=readFileSync("scripts/cloudflare-worker.mjs","utf8");
 assert.ok(worker.indexOf("if(isVulnerabilityProbe(")<worker.indexOf("const canonical=canonicalReadRedirect"));
});
test("normal customer, crawler and partner paths are not blocked",()=>{
 for(const path of ["/","/robots.txt","/sitemap.xml","/.well-known/security.txt","/_next/static/chunks/main.js","/destinations/goa","/flights","/transport","/api/mobility/map","/go/transport/reserve","/real-estate/workspace","/blog/environment","/hotels/git-hotel","/images/secret-garden.jpg"]){
  assert.equal(isVulnerabilityProbe(path),false,path);
 }
});
