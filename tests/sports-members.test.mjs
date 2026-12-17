import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const core=loadTenderTs("src/lib/sports/core.ts");
const members=loadTenderTs("src/lib/sports/members.ts",{"server-only":{}});
const slug="reviewed-wankhede-stadium-2026-12-17",other=slug.replace("17","18");
const fixture={predictionSlug:slug,status:"upcoming",group:"cricket",start:"2026-12-17"};
const report={start:fixture.start,reviewed:true,source:"https://www.icc-cricket.com/fixtures",notes:["A test briefing reserved for one fixture."]};
const encode=item=>JSON.stringify({[slug]:item});
const pass=until=>({sports_research_passes:{[slug]:until}});
test("a pass covers exactly one fixture until expiry",()=>{
 for(const metadata of [null,{},Object.create(pass(60)),pass("60"),pass(50),pass(Infinity),{sports_vip_until:60}])
   assert.equal(members.entitled(metadata,slug,50000),false);
 assert.ok(members.entitled(pass(51),slug,50000));
 assert.equal(members.entitled(pass(51),other,50000),false);
});
test("public channel handles cannot inject URLs or private invites",()=>{
 assert.equal(members.freeChannel("ExampleChannel"),"https://t.me/ExampleChannel");
 for(const bad of ["","https://t.me/example","other?redirect=x","ExampleBot","+abcdefghij","../x"])
   assert.equal(members.freeChannel(bad),null);
});
test("only a reviewed edition with matching date and approved source is eligible",()=>{
 for(const change of [{start:"old"},{source:"https://www.icc-cricket.com.evil.test/"},{reviewed:false},{notes:[]},{notes:["<script>not a briefing</script>"]},{notes:["A selection of betting tips for the match"]}])
   assert.equal(members.researchEdition(fixture,encode({...report,...change})),null);
 for(const change of [{predictionSlug:other},{group:"other"},{status:"results"}])
   assert.equal(members.researchEdition({...fixture,...change},encode(report)),null);
 assert.equal(members.researchEdition(fixture,encode(report)).source,report.source);
});
test("endpoint rejects unauthorized, malformed, cross-match and noncanonical requests",async()=>{
 let calls=0,allowed=false,limited=0,found=false;
 const route=loadTenderTs("src/app/api/sports/members/route.ts",{
  "server-only":{},"@/lib/sports/core":core,"@/lib/sports/members":{...members,researchEdition:m=>members.researchEdition(m,encode(report))},
  "@/lib/security/auth":{authenticatedStorage:async()=>({user:{app_metadata:allowed?pass(2208988800):{},user_metadata:pass(2208988800)}})},
  "@/lib/security/request":{readJson:req=>req.json(),RequestError:Error},
  "@/lib/security/rate-limit":{enforceRateLimit:async()=>{limited++}},
  "@/lib/sports/hub":{getMatchDetail:async()=>{calls++;return found?{match:fixture}:null}}
 });
 const post=(body,origin="https://example.test",authorization="Bearer test")=>route.POST(new Request("https://example.test/api/sports/members",{method:"POST",body:JSON.stringify(body),headers:{origin,authorization}}));
 assert.equal((await post({slug},"https://other.test")).status,403);
 assert.equal((await post({slug},undefined,"")).status,401);
 for(const body of [{},{slug,vip:true},{slug:"../x"}])assert.equal((await post(body)).status,400);
 assert.equal((await post({slug})).status,403);
 assert.equal(calls,0);assert.equal(limited,1);
 allowed=true;
 assert.equal((await post({slug:other})).status,403);
 assert.equal((await post({slug})).status,404);
 found=true;
 const res=await post({slug});
 assert.equal(res.status,200);assert.match(res.headers.get("cache-control"),/private, no-store/);
 assert.deepEqual((await res.json()).notes,report.notes);
});
test("public sports pages and metadata contain no market copy",()=>{
 for(const path of ["src/components/sports/SportsHub.tsx","src/components/sports/MemberAccess.tsx","src/lib/sports/marketplace.ts"])
  assert.doesNotMatch(readFileSync(path,"utf8"),/\b(?:odds|wagers?|bookmakers?|bookie|betting|tips|win[- ]rate|probabilities)\b/i);
});
test("public API retains recorded scores and drops private and market fields",async()=>{
 const route=loadTenderTs("src/app/api/sports/hub/route.ts",{
  "server-only":{},"node:crypto":{},"@/lib/security/request":{},"@/lib/sports/core":core,
  "@/lib/sports/store":{},"@/lib/sports/hub":{getHub:async()=>({matches:[{...fixture,scores:[],insight:{books:1},oddsStale:true,notes:["private"]}]})}
 });
 const res=await route.GET(new Request("https://example.test/api/sports/hub"));
 assert.equal(res.status,200);
 const data=await res.json();
 assert.deepEqual(data.matches[0].scores,[]);
 assert.equal(data.matches[0].predictionSlug,slug);
 assert.doesNotMatch(JSON.stringify(data),/insight|books|odds|private|notes/);
});
