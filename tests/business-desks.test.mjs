import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const read=p=>fs.readFileSync(p,"utf8");
function load(file,mocks={}){
  const out={};
  const {outputText}=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  new Function("exports","require",outputText)(out,id=>{
    if(Object.hasOwn(mocks,id))return mocks[id];
    if(id.startsWith("@/"))return load("src/"+id.slice(2)+".ts",mocks);
    const local=file.slice(0,file.lastIndexOf("/")+1)+id.slice(2)+".ts";
    return load(local,mocks);
  });
  return out;
}
const model=load("src/lib/business/model.ts");
const {parse}=load("src/lib/business/input.ts");
const entry={action:"save",desk:"travel",title:"Test trip",place:"Tokyo",due:"2027-01-01",step:1,currency:"JPY",amount:20.4,units:3,notes:""};
test("worldwide quotes and local currency rules",()=>{
  assert.equal(model.total(parse(entry,false).row),61.2);
  assert.equal(parse({...entry,desk:"tender",units:1},false).row.currency,"JPY");
  assert.equal(parse({...entry,desk:"estate",units:1,currency:"INR"},false).row.currency,"INR");
  for(const patch of [{desk:"estate",units:1},{units:0},{step:4},{amount:0.001},{amount:-1},{due:"2027-02-29"},{title:"<script>"},{notes:"x".repeat(501)},{owner_id:"spoof"},{desk:"constructor"},{currency:"ZZZ"}]){
    assert.throws(()=>parse({...entry,...patch},false));
  }
});
test("prices and access expiry cannot be supplied by customers",()=>{
  assert.equal(parse({action:"order",desk:"tender"},false).price_inr,299);
  assert.throws(()=>parse({action:"order",desk:"estate",price_inr:1},false));
  assert.throws(()=>parse({action:"billing",status:"paid"},false),e=>e.status===403);
  assert.equal(model.active({status:"paid",expires_at:"2027-01-01"},Date.parse("2027-01-01")),false);
  assert.equal(model.active({status:"invoiced",expires_at:"2027-01-01"},0),false);
});
test("exports isolate desks and escape formulas and quotes",()=>{
  const csv=model.exportRows([{...entry,title:'=TEST("x")'},{...entry,title:"secret",desk:"estate"}],"travel");
  assert.ok(csv.includes(`"'=TEST(""x"")"`));assert.ok(!csv.includes("secret"));
});
test("service tables have RLS, direct client revokes and serialized quota checks",()=>{
  const sql=read("supabase/migrations/20261221180000_business_desks.sql");
  for(const t of ["orders","entries"])assert.ok(sql.includes("business_"+t+" enable row level security"));
  assert.match(sql,/from public,anon,authenticated/);
  assert.match(sql,/pg_advisory_xact_lock/);
});
function api(role="member"){
  const calls=[];
  const q=new Proxy({}, {get(_,key){
    if(key==="then")return resolve=>resolve({data:[],error:null});
    return (...args)=>{calls.push([key,...args]);return q};
  }});
  const auth={authenticatedStorage:async()=>({user:{id:"owner",email:"sample@example.invalid",email_confirmed_at:"yes",app_metadata:{role}}})};
  const route=load("src/app/api/business/route.ts",{"@/lib/security/request":load("src/lib/security/request.ts"),"@/lib/security/auth":auth,"@/lib/security/rate-limit":{enforceRateLimit:async()=>{}},"@supabase/supabase-js":{createClient:()=>q}});
  return {route,calls};
}
test("non-admin reads and deletes stay owner scoped; billing requires admin and prior invoice",async()=>{
  const previous=[process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY];
  process.env.NEXT_PUBLIC_SUPABASE_URL="https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY="test-only";
  try{
    const {route,calls}=api(),url="https://example.invalid/api/business";
    const res=await route.GET(new Request(url));
    assert.equal(res.status,200);assert.match(res.headers.get("cache-control"),/private, no-store/);
    assert.equal(calls.filter(([op,col,id])=>op==="eq"&&col==="owner_id"&&id==="owner").length,2);
    const id="11111111-1111-4111-8111-111111111111";
    const post=body=>new Request(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    calls.length=0;
    await route.POST(post({action:"remove",version:1,id}));
    assert.ok(calls.some(([op,col,value])=>op==="eq"&&col==="owner_id"&&value==="owner"));
    const billing={action:"billing",id,status:"paid",reference:"test-ref"};
    assert.equal((await route.POST(post(billing))).status,403);
    const admin=api("admin");
    assert.equal((await admin.route.POST(post(billing))).status,200);
    assert.ok(admin.calls.some(([op,col,list])=>op==="in"&&col==="status"&&list.join()==="invoiced"));
  }finally{
    ["NEXT_PUBLIC_SUPABASE_URL","SUPABASE_SERVICE_ROLE_KEY"].forEach((key,i)=>{
      if(previous[i]===undefined)delete process.env[key];else process.env[key]=previous[i];
    });
  }
});
