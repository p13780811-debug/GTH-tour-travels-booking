import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const recoveryUrl=new URL("../src/app/destinations/directory-read-recovery.ts",import.meta.url);
const source=readFileSync(new URL("../src/app/destinations/directory-snapshot.ts",import.meta.url),"utf8")
 .replace('"./directory-read-recovery"',JSON.stringify(recoveryUrl.href));
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {directorySnapshotKey,readRegionalDirectory}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
import {DirectorySourceUnavailable,isTemporaryDirectoryFailure} from "../src/app/destinations/directory-read-recovery.ts";
const rows=[{name:"A city",slug:"a-city-in",country:"India",country_code:"IN",description:"A public record"}];
function fixture(){let now=1_800_000_000_000;const values=new Map();return {now:()=>now,advance:ms=>{now+=ms},values,store:{match:async key=>values.get(key.url)?.clone(),put:async(key,response)=>{values.set(key.url,response.clone())},delete:async key=>values.delete(key.url)}}}
const key=directorySnapshotKey(1,"","","name"),failed=async()=>{throw new DirectorySourceUnavailable()};
test("only the first two unfiltered worldwide A–Z pages get independent keys",()=>{
 assert.ok(key);assert.notEqual(key.url,directorySnapshotKey(2,"","","name").url);
 for(const args of [[3,"","","name"],[1,"India","","name"],[1,"","Asia","name"],[1,"","","country"]])assert.equal(directorySnapshotKey(...args),null);
});
test("source snapshot reduces reads, has a strict stale limit, never refreshes its own lifetime",async()=>{
 const f=fixture();let calls=0;
 await readRegionalDirectory(f.store,key,async()=>{calls++;return rows},f.now);
 assert.deepEqual(await readRegionalDirectory(f.store,key,async()=>{calls++;return []},f.now),{rows,snapshotAt:null});
 assert.equal(calls,1);const at=f.now();f.advance(600001);
 assert.deepEqual(await readRegionalDirectory(f.store,key,failed,f.now),{rows,snapshotAt:at});
 f.advance(3000000);await assert.rejects(readRegionalDirectory(f.store,key,failed,f.now),DirectorySourceUnavailable);
});
test("auth/config errors cannot use stale rows; successful empty results remove snapshots",async()=>{
 const f=fixture();await readRegionalDirectory(f.store,key,async()=>rows,f.now);f.advance(600001);
 await assert.rejects(readRegionalDirectory(f.store,key,async()=>{throw Error("authorization")},f.now),/authorization/);
 assert.deepEqual(await readRegionalDirectory(f.store,key,async()=>[],f.now),{rows:[],snapshotAt:null});
 assert.equal(f.values.size,0);await assert.rejects(readRegionalDirectory(f.store,key,failed,f.now),DirectorySourceUnavailable);
});
test("snapshot stores only selected public fields and does not share pages",async()=>{
 const f=fixture();await readRegionalDirectory(f.store,key,async()=>[{...rows[0],private_note:"do not store"}],f.now);
 const cached=await f.store.match(key);assert.ok(!(await cached.text()).includes("private_note"));
 const second=directorySnapshotKey(2,"","","name");await assert.rejects(readRegionalDirectory(f.store,second,failed,f.now),DirectorySourceUnavailable);
});
test("temporary gateway and statement timeout only, not auth or quota",()=>{
 assert.equal(isTemporaryDirectoryFailure({status:503,error:{code:"PGRST002"}}),true);
 assert.equal(isTemporaryDirectoryFailure({status:500,error:{code:"57014"}}),true);
 for(const status of [400,401,403,429])assert.equal(isTemporaryDirectoryFailure({status,error:{code:"57014"}}),false);
});
