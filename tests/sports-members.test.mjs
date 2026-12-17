import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const core=loadTenderTs("src/lib/sports/core.ts");
const members=loadTenderTs("src/lib/sports/members.ts",{"server-only":{}});
const slug="reviewed-wankhede-stadium-2026-12-17";
const fixture={title:"Test",status:"upcoming",group:"cricket",links:{},oddsUpdatedAt:1,
  insight:{books:2,outcomes:[{name:"A",probability:.37},{name:"B",probability:.63}]}};
test("expiry is strict, bounded and cannot come from inherited metadata",()=>{
 for(const metadata of [null,{},Object.create({sports_vip_until:60}),{sports_vip_until:"60"},{sports_vip_until:50},{sports_vip_until:Infinity}])
   assert.equal(members.entitled(metadata,50000),false);
 assert.ok(members.entitled({sports_vip_until:51},50000));
});
test("alert targets exclude arbitrary hosts, spoofed hosts and query parameters",()=>{
 const link="https://t.me/+abcdefghijkl";
 assert.equal(members.alertChannels(link,"https://chat.whatsapp.com/abcdefghijkl").length,2);
 for(const bad of [link+"?next=x",link+"/","https://t.me.example.org/+abcdefghijkl","javascript:alert(1)"])
   assert.equal(members.alertChannels(bad,bad).length,0);
});
test("market gap only uses current upcoming information",()=>{
 assert.match(members.matchBrief(fixture).join(" "),/B leads A by 26.0/);
 for(const change of [{oddsStale:true},{insight:null},{oddsUpdatedAt:null},{status:"results",scores:[]}]){
  assert.doesNotMatch(members.matchBrief({...fixture,...change}).join(" "),/percentage points/);
 }
});
test("member endpoint rejects forged access, excessive fields and missing fixtures",async()=>{
 let calls=0,allowed=false,limited=0;
 const route=loadTenderTs("src/app/api/sports/members/route.ts",{
  "server-only":{},"@/lib/sports/core":core,"@/lib/sports/members":members,
  "@/lib/security/auth":{authenticatedStorage:async()=>({user:{app_metadata:allowed?{sports_vip_until:2208988800}:{},user_metadata:{sports_vip_until:2208988800}}})},
  "@/lib/security/request":{readJson:req=>req.json(),RequestError:Error},
  "@/lib/security/rate-limit":{enforceRateLimit:async()=>{limited++}},
  "@/lib/sports/hub":{getMatchDetail:async s=>{calls++;return s===slug?{match:fixture}:null}}
 });
 const post=(body,origin="https://example.test",authorization="Bearer test")=>route.POST(new Request("https://example.test/api/sports/members",{method:"POST",body:JSON.stringify(body),headers:{origin,authorization}}));
 assert.equal((await post({slug},"https://other.test")).status,403);
 assert.equal((await post({slug},undefined,"")).status,401);
 assert.equal((await post({slug,vip:true})).status,400);
 assert.equal((await post({slug:"../x"})).status,400);
 assert.equal((await post({slug})).status,403);
 assert.equal(calls,0);assert.equal(limited,1);
 allowed=true;
 assert.equal((await post({slug:slug+"0"})).status,400);
 assert.equal((await post({slug:slug.replace("17","18")})).status,404);
 const res=await post({slug});
 assert.equal(res.status,200);assert.match(res.headers.get("cache-control"),/private, no-store/);
 const data=await res.json();assert.deepEqual(data.channels,[]);assert.ok(data.notes.length>1);
});
