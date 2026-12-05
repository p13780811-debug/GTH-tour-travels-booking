// One bounded, read-only export attempt. NEVER writes GitHub, the database,
// deployed assets or a prior snapshot. The artifact requires independent review.
import assert from "node:assert/strict";
import {mkdir,writeFile,rename,rm} from "node:fs/promises";
import {existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {parse} from "dotenv";
import {createClient} from "@supabase/supabase-js";
import {loadTenderTs as load} from "../tests/helpers/tender-upgrade-loader.mjs";
const output=resolve(process.argv[2]||".");
assert.ok(process.argv.length===3&&output.startsWith(resolve(process.env.RUNNER_TEMP||"/tmp")+"/"),"Export only to a private temporary review directory");
assert.ok(!existsSync(output),"Never overwrite an existing review extract");
const env=parse(process.env.GTH_CLOUDFLARE_RUNTIME_ENV||"");
const url=env.NEXT_PUBLIC_SUPABASE_URL?.trim(),key=env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
delete process.env.GTH_CLOUDFLARE_RUNTIME_ENV;
assert.ok(url&&new URL(url).protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(new URL(url).hostname)&&new URL(url).pathname==="/"&&!new URL(url).username&&!new URL(url).password&&!new URL(url).search,"Public source URL missing");
assert.ok(key&&!key.startsWith("sb_secret_"),"Anonymous public key missing");
if(key.split(".").length===3)assert.equal(JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString()).role,"anon");
else assert.ok(key.startsWith("sb_publishable_"));
const country=load("src/lib/destinations/country.ts");
const detail=load("src/app/destinations/[slug]/destination-detail-snapshot.ts",{"../../../lib/destinations/country":country});
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const fields="id,slug,name,description,country,country_code,is_active,media_rights_verified,source_name,source_url,seo_title,seo_description";
const minRows=38000,maxRows=100000,limit=1000,maxShard=2097152,maxTotal=100*1024*1024;
const hash=b=>createHash("sha256").update(b).digest("hex");
const start=Date.now(),deadline=start+180000;
function signal(){const left=deadline-Date.now();assert.ok(left>0,"Bounded export deadline reached");return AbortSignal.timeout(Math.min(left,12000));}
const count=async()=>{
 const q=await db.from("destinations").select("id",{count:"exact",head:true}).eq("is_active",true).limit(1).abortSignal(signal());
 if(q.error||!Number.isSafeInteger(q.count)||q.count<minRows||q.count>maxRows)throw Error("Public count unavailable or outside reviewed bounds");
 return q.count;
};
const expected=await count(); // one count; stop before paging if source unavailable
const buckets=new Map(),ids=new Set(),slugs=new Set();let cursor="",total=0;
while(total<expected){
 let q=db.from("destinations").select(fields).eq("is_active",true).order("id").limit(Math.min(limit,expected-total));
 if(cursor)q=q.gt("id",cursor);
 const result=await q.abortSignal(signal());
 if(result.error||!Array.isArray(result.data)||!result.data.length||result.data.length>Math.min(limit,expected-total))throw Error("Public catalogue read incomplete; no publication");
 for(const raw of result.data){
  const row=detail.projectDestinationSnapshotRow(raw,raw?.slug||"","");
  assert.ok(row&&row.id>cursor&&!ids.has(row.id)&&!slugs.has(row.slug),"Malformed/duplicate or unordered public identity; no publication");
  cursor=row.id;ids.add(row.id);slugs.add(row.slug);total++;
  const bucket=hash(row.slug).slice(0,2),rows=buckets.get(bucket)||[];rows.push(row);buckets.set(bucket,rows);
 }
 await new Promise(r=>setTimeout(r,500));
}
assert.equal(total,expected);assert.equal(await count(),expected,"Source count changed during export; discard");
const extra=await db.from("destinations").select("id").eq("is_active",true).gt("id",cursor).limit(1).abortSignal(signal());
assert.ok(!extra.error&&Array.isArray(extra.data)&&extra.data.length===0,"Unexpected additional rows; discard");
const partial=output+".partial";
assert.ok(!existsSync(partial),"Existing partial export");
try{
 await mkdir(join(partial,"assets"),{recursive:true});
 const manifest={version:1,generatedAt:start,count:total,shards:{}};let bytes=0;
 for(const [bucket,rows] of [...buckets].sort(([a],[b])=>a.localeCompare(b))){
  const body=Buffer.from(JSON.stringify(rows));
  assert.ok(body.length<=maxShard&&rows.length<=4096,"Shard exceeds static asset budget");
  bytes+=body.length;assert.ok(bytes<=maxTotal,"Catalogue exceeds total asset budget");
  const sha256=hash(body);
  await writeFile(join(partial,"assets",sha256+".json"),body,{flag:"wx"});
  manifest.shards[bucket]={sha256,bytes:body.length,count:rows.length};
 }
 await writeFile(join(partial,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
 await rename(partial,output);
 console.log("PUBLIC_CATALOGUE_EXPORT_REVIEW_ONLY",JSON.stringify({count:total,shards:buckets.size,bytes,generatedAt:start,consistentCount:true,publication:false}));
}catch(error){await rm(partial,{recursive:true,force:true});throw error;}
