import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
function load(path,imports={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText,{
  module:mod,exports:mod.exports,URL,URLSearchParams,
  require:name=>{if(name in imports)return imports[name];throw Error("Unexpected dependency "+name);}
 },{timeout:2000});
 return mod.exports;
}
const discovery=load("src/lib/tours/discovery.ts");
const partnerSearch=load("src/lib/travel/partner-search.ts");
const destinationAdapter=load("src/lib/tours/destination-partner-catalog.ts",{
 "server-only":{},
 "../router/deepLinkFactory":{reviewedExperienceProductHref:()=>null},
 "@supabase/supabase-js":{},
 "next/cache":{unstable_cache:fn=>fn},
 "@/lib/travel/partner-search":partnerSearch,
 "@/lib/travel/cruise-provider-search":{GETYOURGUIDE_PARTNER_ID:"test"}
});
const scope=load("src/lib/mobile/app-experience-scope.ts",{
 "./nearby-travel-area":load("src/lib/mobile/nearby-travel-area.ts"),
 "../tours/discovery":discovery,
 "../tours/supplier-products":load("src/lib/tours/supplier-products.ts",{"../router/deepLinkFactory":{}}),
 "../travel/partner-search":partnerSearch,
 "../tours/destination-partner-catalog":destinationAdapter
});
const area={city:"Bhatpāra",country:"IN"};
const ready=(...items)=>({status:"ready",items});
const empty={status:"empty",items:[]};
const unavailable={status:"unavailable",items:[]};
const preview=(city,country="India",id=1)=>({id,title:"Supplier title "+id,city:{id:4,name:city,country}});

test("exact original inventory wins and prevents broader catalogue requests",async()=>{
 const reads=[];
 const result=await scope.findAppExperienceProducts(area,"India",async city=>{
  reads.push(city);
  return [ready(preview("Bhatpara")),empty];
 });
 assert.deepEqual(reads,["Bhatpāra"]);
 assert.equal(result.city,"Bhatpāra");
 assert.equal(result.items.length,1);
});
test("Bhatpara empty or unavailable broadens only to verified Kolkata and rejects mismatched cards before dedupe",async()=>{
 const reads=[];
 const result=await scope.findAppExperienceProducts(area,"India",async city=>{
  reads.push(city);
  return city===area.city?[empty,unavailable]:[
   ready(preview("Mumbai"),preview("Kolkata","United States"),preview("Kolkata")),
   ready(preview("Kolkata"),preview("Kolkata","India",2))
  ];
 });
 assert.deepEqual(reads,["Bhatpāra","Kolkata"]);
 assert.equal(result.status[0].unavailable,true);
 assert.equal(result.status[1].unavailable,false);
 assert.equal(result.city,"Kolkata");
 assert.equal(result.items.length,2);
 assert.ok(result.items.every(item=>item.city.name==="Kolkata"&&item.city.country==="India"));
});
test("unreviewed towns and wrong-country Bhatpara never query an unrelated city or publish country cards",async()=>{
 for(const city of [{city:"Pune Suburb",country:"IN"},{city:"Bhatpara",country:"GB"}]){
  const reads=[];
  const result=await scope.findAppExperienceProducts(city,"India",async name=>{reads.push(name);return [ready(preview("Kolkata")),empty];});
  assert.deepEqual(reads,[city.city]);
  assert.equal(result.items.length,0);
  assert.equal(result.nearby,null);
 }
});
test("Kolkata and India discovery use separate exact supplier activity pages and established tracking",()=>{
 const links=scope.appExperiencePartnerLinks(area,"Kolkata","India");
 for(const [key,path] of [["city","/en-IN/destination/c271-kolkata/1-things-to-do/"],["country","/en-IN/destination/co1039-india/1-things-to-do/"]]){
  const tracked=new URL(links[key]);
  assert.equal(tracked.protocol,"https:");
  assert.equal(tracked.hostname,"tp.media");
  assert.equal(tracked.searchParams.get("marker"),"417668");
  const supplier=new URL(tracked.searchParams.get("u"));
  assert.equal(supplier.protocol,"https:");
  assert.equal(supplier.hostname,"www.klook.com");
  assert.equal(supplier.pathname,path);
  assert.equal(supplier.searchParams.size,0);
 }
 const gb=scope.appExperiencePartnerLinks({city:"Bhatpara",country:"GB"},null,"United Kingdom");
 assert.equal(gb.city,null);
 assert.equal(new URL(gb.country,"https://gth.test").searchParams.get("destination"),"United Kingdom");
});
test("supported budget and currency stay on first-party Kolkata discovery",()=>{
 const filters=discovery.parseTourFilters({city:"Bhatpara",maxPrice:"1200",currency:"INR"}).filters;
 const url=new URL(scope.appExperienceDiscoveryHref("Kolkata",filters),"https://gth.test");
 assert.equal(url.pathname,"/tours");
 assert.equal(url.searchParams.get("city"),"Kolkata");
 assert.equal(url.searchParams.get("currency"),"INR");
 assert.equal(url.searchParams.get("maxPrice"),"1200");
});

test("existing destination adapter keeps its reviewed city routes and rejects unreviewed IDs",()=>{
 const cases=[
  ["Goa","India","c178-goa"],["Mumbai","India","c132-mumbai"],
  ["London","United Kingdom","c106-london"],["Dubai","United Arab Emirates","c78-dubai"]
 ];
 for(const [city,country,id] of cases)for(const [group,suffix] of [["tours","1001-tours"],["activities","1-things-to-do"]]){
  const link=new URL(destinationAdapter.destinationExperienceLinks(city,country,group).klook);
  assert.equal(link.searchParams.get("sub_id"),"gth_destination_"+group);
  assert.equal(new URL(link.searchParams.get("u")).pathname,`/en-IN/destination/${id}/${suffix}/`);
 }
 assert.equal(destinationAdapter.reviewedKlookExperienceHref("unreviewed","activities"),null);
 assert.equal(destinationAdapter.reviewedKlookExperienceHref("c271-kolkata","tours"),null);
 assert.equal(destinationAdapter.reviewedKlookExperienceHref("co1039-india","tours"),null);
});

test("supplier uncertainty is not empty coverage and preserves genuinely matching products",async()=>{
 const missing=await scope.findAppExperienceProducts(area,"India",async city=>city===area.city?[empty,unavailable]:[empty,empty]);
 assert.equal(missing.status[0].coverage,"partial");
 assert.equal(missing.status[1].coverage,"empty");
 const mixed=await scope.findAppExperienceProducts(area,"India",async()=>[ready(preview("Bhatpara"),preview("Bhatpara","Bangladesh",2)),unavailable]);
 assert.equal(mixed.status[0].coverage,"partial");
 assert.equal(mixed.items.length,1);
 assert.equal(mixed.items[0].city.country,"India");
 const unknown=await scope.findAppExperienceProducts(area,"India",async()=>[unavailable,unavailable]);
 assert.ok(unknown.status.every(check=>check.coverage==="unavailable"));
});