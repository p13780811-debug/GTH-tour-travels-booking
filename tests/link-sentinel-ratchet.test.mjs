import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {spawnSync,execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
const script=resolve("scripts/link-sentinel-audit.mjs");
test("ratchet allows exact non-runtime fixture only and fails a new runtime booking bypass",()=>{
 const root=mkdtempSync(join(tmpdir(),"gth-link-ratchet-"));
 try{
  const fixture='const sample="https://hotel.gthproglobal.com/";\n';
  mkdirSync(join(root,"tests"),{recursive:true});mkdirSync(join(root,"src/lib/router"),{recursive:true});
  writeFileSync(join(root,"src/lib/router/providerRegistry.ts"),'const x={allowedHosts:["hotel.gthproglobal.com","www.trip.com"]};');
  writeFileSync(join(root,"tests/fixture.mjs"),fixture);
  const blob=createHash("sha1").update("blob "+Buffer.byteLength(fixture)+"\0").update(fixture).digest("hex");
  writeFileSync(join(root,"link-sentinel-baseline.json"),JSON.stringify({version:1,entries:[{path:"tests/fixture.mjs",blob,reason:"Test-only fixture"}]}));
  execFileSync("git",["init","-q"],{cwd:root});execFileSync("git",["add","."],{cwd:root});
  const run=()=>spawnSync(process.execPath,[script,"--strict"],{cwd:root,encoding:"utf8",env:{...process.env,GITHUB_EVENT_NAME:"",GITHUB_BASE_REF:""}});
  assert.equal(run().status,0);
  writeFileSync(join(root,"src/new.tsx"),'export const New=()=> <a href="https://www.trip.com/hotels/">Book</a>;');
  execFileSync("git",["add","src/new.tsx"],{cwd:root});
  const blocked=run();assert.equal(blocked.status,1);assert.match(blocked.stdout,/UNRESOLVED src\/new\.tsx/);
  writeFileSync(join(root,"src/lib/router/deepLinkFactory.ts"),'const APPROVED_DISCOVERY_URLS=["https://www.trip.com/hotels/"] as const; export const approvedDiscoveryHref=(value)=>value;');
  writeFileSync(join(root,"src/new.tsx"),'import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory"; export const New=()=> <><a href={approvedDiscoveryHref("https://www.trip.com/hotels/")}>Discover</a><a href="https://www.trip.com/hotels/">Book</a></>;');
  execFileSync("git",["add","src"],{cwd:root});
  assert.equal(run().status,1,"Registered discovery does not exempt direct booking CTA");
  writeFileSync(join(root,"src/new.tsx"),'export const New=()=> <a href="javascript:alert(1)">Book</a>;');
  execFileSync("git",["add","src/new.tsx"],{cwd:root});
  const unsafe=run();assert.equal(unsafe.status,1);assert.match(unsafe.stdout,/unsafe-scheme/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
