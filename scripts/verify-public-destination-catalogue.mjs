// Verify every committed public asset; an empty bootstrap is disabled, not ready.
import assert from "node:assert/strict";
import {readFileSync,readdirSync,existsSync} from "node:fs";
import {join} from "node:path";
import {createHash,webcrypto} from "node:crypto";
import {loadTenderTs as load} from "../tests/helpers/tender-upgrade-loader.mjs";
const manifest=JSON.parse(readFileSync("src/lib/destinations/offline-catalogue-manifest.json","utf8"));
const root="public/__gth_catalogue/v1";
const files=existsSync(root)?readdirSync(root).sort():[];
if(manifest.version===1&&manifest.generatedAt===0&&manifest.count===0&&Object.keys(manifest.shards).length===0){
 assert.equal(files.length,0,"Unreviewed assets must not ship with disabled manifest");
 if(process.argv.includes("--require-ready"))throw Error("No reviewed complete public catalogue has been published");
 console.log("OFFLINE_CATALOGUE_DISABLED: no complete reviewed export installed");
 process.exit(0);
}
const country=load("src/lib/destinations/country.ts");
const detail=load("src/app/destinations/[slug]/destination-detail-snapshot.ts",{"../../../lib/destinations/country":country});
const offline=load("src/app/destinations/[slug]/destination-offline-catalogue.ts",{"../../../lib/destinations/country":country,"./destination-detail-snapshot":detail,"../../../lib/destinations/offline-catalogue-manifest.json":manifest},{crypto:webcrypto,TextDecoder,fetch});
assert.ok(offline.validOfflineManifest(manifest,Date.now()),"Incomplete or expired offline catalogue");
const expected=Object.values(manifest.shards).map(r=>r.sha256+".json").sort();
assert.deepEqual(files,expected,"Extra or missing static catalogue assets");
const ids=new Set(),slugs=new Set();let count=0;
for(const [bucket,ref] of Object.entries(manifest.shards)){
 const body=readFileSync(join(root,ref.sha256+".json"));
 assert.equal(body.length,ref.bytes);assert.equal(createHash("sha256").update(body).digest("hex"),ref.sha256);
 const rows=JSON.parse(body.toString("utf8"));assert.ok(Array.isArray(rows));assert.equal(rows.length,ref.count);
 for(const value of rows){
  const row=detail.projectDestinationSnapshotRow(value,value?.slug||"","");
  assert.ok(row&&!ids.has(row.id)&&!slugs.has(row.slug),"Invalid or duplicate public identity");
  assert.deepEqual(Object.keys(value).sort(),Object.keys(row).sort(),"Unexpected public fields");
  assert.equal(createHash("sha256").update(row.slug).digest("hex").slice(0,2),bucket);
  ids.add(row.id);slugs.add(row.slug);count++;
 }
}
assert.equal(count,manifest.count);console.log("OFFLINE_CATALOGUE_ASSETS_VERIFIED",count,expected.length);
