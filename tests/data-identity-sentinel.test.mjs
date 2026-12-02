import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const identity=loadTenderTs("src/lib/destinations/country.ts");
const links=loadTenderTs("src/lib/destinations/detail-link.ts",{"./country":identity});
const resolver=loadTenderTs("src/lib/destinations/identity-lookup.ts",{"./country":identity});
const board=loadTenderTs("src/lib/mobile/research-board.ts");
const read=p=>readFileSync(p,"utf8");
test("legacy URLs remain valid, exact stored country survives and duplicate filters fail closed",()=>{
 assert.equal(identity.parseDestinationCountry(undefined),"");
 assert.equal(identity.parseDestinationCountry(["India","Canada"]),null);
 assert.equal(identity.parseDestinationCountry(""),null);
 assert.equal(identity.parseDestinationCountry("India&x=1"),null);
 assert.equal(identity.parseDestinationCountry("United Kingdom"),"United Kingdom");
 assert.equal(links.destinationDetailHref({slug:"london",country:"United Kingdom"}),"/destinations/london?country=United%20Kingdom");
 assert.equal(links.destinationDetailHref({slug:"london",country:"United Kingdom",storedCountry:null}),"/destinations/london");
 const a={slug:"london",country:"United Kingdom"},b={slug:"london",country:"Canada"};
 assert.equal(identity.uniqueDestinationRow([a,b],"london","").status,"ambiguous");
 assert.equal(identity.uniqueDestinationRow([a,a],"london","United Kingdom").status,"ambiguous");
 assert.equal(identity.uniqueDestinationRow([b],"london","United Kingdom").status,"ambiguous");
 assert.equal(identity.uniqueDestinationRow([a],"london","United Kingdom").row,a);
 assert.equal(identity.uniqueDestinationRow([],"london","Canada").status,"missing");
});
test("research desk stores both identities, rejects injected extra parameters and malformed escapes",()=>{
 const a={kind:"destination",href:"/app/destinations/london?country=United%20Kingdom",title:"London",subtitle:"United Kingdom"};
 const b={...a,href:"/app/destinations/london?country=Canada",subtitle:"Canada"};
 const saved=board.saveResearch(board.saveResearch([],a),b);
 assert.equal(saved.length,2);
 for(const href of [a.href+"&country=Canada","/app/destinations/london?country=%","/app/destinations/london?country=Canada%2F..","/app/destinations/london?country=Canada#x"]){assert.equal(board.saveResearch(saved,{...a,href}).length,2);}
});
test("web, app detail and preparation use exact country and reject ambiguous results",()=>{
 const mobile=read("src/lib/mobile/destination-catalog.ts"),web=read("src/app/destinations/[slug]/page.tsx"),app=read("src/app/app/[section]/[id]/page.tsx"),prepare=read("src/app/app/[section]/[id]/prepare/page.tsx");
 for(const s of [mobile,web]){assert.match(s,/resolveDestinationIdentity/);assert.match(s,/\.eq\("country",\s*country(?:Filter)?\)/);assert.match(s,/\.eq\("country_code",countryCode\)/);assert.match(s,/\.eq\("is_active",\s*true\)/);assert.match(s,/\.limit\(2\)/);}
 assert.match(read("src/lib/destinations/identity-lookup.ts"),/uniqueDestinationRow/);
 assert.match(web,/match\.status==="ambiguous"\)return null/);
 assert.match(mobile,/fallback:match\.status==="missing"&&!country/);
 assert.match(app,/href=\{identityHref\}/);assert.match(app,/href=\{prepareHref\}/);assert.match(prepare,/record\.identityHref/);
});
test("public OSM directory and supplier inventory preserve existing source and booking proof",()=>{
 const api=read("src/app/api/hotels/route.ts"),mobile=read("src/lib/mobile/catalog.ts"),ui=read("src/app/hotels/results/HotelResults.tsx"),persisted=read("src/lib/tours/persisted-inventory.ts"),partner=read("src/lib/tours/destination-partner-catalog.ts");
 for(const x of [api,mobile])assert.match(x,/\.eq\("source","osm"\)/);
 for(const field of ["exact_property_verified","program_approved"])assert.match(api,new RegExp('\\.eq\\("'+field+'",true\\)'));
 assert.match(api,/safeVerifiedHotelAffiliateUrl/);assert.match(api,/affiliate_link: null/);
 assert.match(ui,/location_scope==="OSM city tag"/);
 assert.match(mobile,/OpenStreetMap directory record/);
 assert.match(persisted,/row\.source_verified!==true/);assert.match(persisted,/Number\.isSafeInteger\(Number\(row\.provider_product_id\)\)/);
 assert.match(partner,/row\.source_name\.trim\(\)/);
 for(const file of ["src/lib/mobile/destination-catalog.ts","src/lib/tours/persisted-inventory.ts","src/app/api/hotels/route.ts"])assert.doesNotMatch(read(file),/Math\.random\(|faker\.|SUPABASE_SERVICE_ROLE_KEY/);
});

test("OSM attribution is validated before publishing directory cards or detail pages",()=>{
 for(const file of ["src/app/api/hotels/route.ts","src/lib/mobile/catalog.ts","src/lib/mobile/discovery.ts","src/app/hotels/stay/[id]/page.tsx"]){const source=read(file);assert.match(source,/https:\/\/www\.openstreetmap\.org\//);assert.match(source,/source_license[!=]==?"ODbL-1\.0"/);}
 const rail=read("src/components/mobile/MobileDiscoveryRail.tsx");assert.match(rail,/key=\{kind==="destination"\?item.href:item.id\}/);assert.match(read("src/lib/mobile/destination-catalog.ts"),/id:row.slug,title:row.name/);
 assert.match(read("src/app/app/[section]/[id]/page.tsx"),/record\.identityHref\?\?sectionUrl\+"\/"\+id/);
});

test("verified suffix aliases and direct rows share one country-aware canonical, never a city-name guess",async()=>{
 const india={slug:"mumbai-in",name:"Mumbai",country:"India",country_code:"IN",is_active:true};
 const legacy={...india,slug:"mumbai",country:null,country_code:null};
 const calls=[];
 const read=async(slug,country,code)=>{calls.push([slug,country,code]);return [legacy,india].filter(r=>r.slug===slug&&r.is_active&&(!country||r.country===country)&&(!code||r.country_code===code));};
 const alias=await resolver.resolveDestinationIdentity("mumbai","India",read);
 assert.equal(alias.row,india);assert.equal(alias.canonicalSlug,"mumbai");assert.equal(alias.canonicalCountry,"India");
 assert.deepEqual(calls,[["mumbai","India",undefined],["mumbai-in","India","IN"]]);
 calls.length=0;
 const direct=await resolver.resolveDestinationIdentity("mumbai-in","India",read);
 assert.equal(direct.row,india);assert.equal(direct.canonicalSlug,"mumbai");assert.equal(direct.canonicalCountry,"India");
 assert.equal(resolver.destinationCanonicalPath(direct.canonicalSlug,direct.canonicalCountry),"/destinations/mumbai?country=India");
 assert.deepEqual(calls,[["mumbai-in","India",undefined],["mumbai","India",undefined]]);
 const unqualified=await resolver.resolveDestinationIdentity("mumbai-in","",read);
 assert.equal(unqualified.canonicalSlug,"mumbai");assert.equal(unqualified.canonicalCountry,"India");
 assert.equal((await resolver.resolveDestinationIdentity("mumbai","Canada",read)).status,"missing");
 assert.equal((await resolver.resolveDestinationIdentity("mumbai","",read)).row,legacy);
 for(const [country,code] of [["India","IN"],["United Kingdom","GB"],["Brazil","BR"],["Ghana","GH"],["New Zealand","NZ"],["Türkiye","TR"],["United States of America","US"]])assert.equal(resolver.countryIso2(country),code);
 assert.equal(resolver.countryIso2("Not a country"),null);
 assert.equal(resolver.countryIso2("constructor"),null);
 const base={...india,slug:"mumbai"};
 const both=async(slug,country)=>[base,india].filter(r=>r.slug===slug&&r.country===country);
 assert.equal((await resolver.resolveDestinationIdentity("mumbai","India",both)).row,base);
 assert.equal((await resolver.resolveDestinationIdentity("mumbai-in","India",both)).canonicalSlug,"mumbai-in");
 let reads=0;
 assert.equal((await resolver.resolveDestinationIdentity("mumbai","India",async()=>{reads++;return [base,base];})).status,"ambiguous");assert.equal(reads,1);
 reads=0;
 await assert.rejects(resolver.resolveDestinationIdentity("mumbai","India",async()=>{reads++;throw Error("Source unavailable");}));assert.equal(reads,1);
 for(const bad of [{...india,country_code:"CA"},{...india,is_active:false},{...india,country:"Canada"},{...india,slug:"other-in"}]){
  const result=await resolver.resolveDestinationIdentity("mumbai","India",async slug=>slug==="mumbai"?[]:[bad]);
  assert.equal(result.status,"ambiguous");
 }
 reads=0;
 assert.equal((await resolver.resolveDestinationIdentity("mumbai","India&x=1",async()=>{reads++;return [];})).status,"missing");assert.equal(reads,0);
});

test("web generateMetadata executes verified alias resolution, preserves editorial approval and rejects mismatches",async()=>{
 const data=loadTenderTs("src/data/destinations.ts");
 const geo=loadTenderTs("src/lib/destinations/geography.ts",{"./country":identity});
 const rows=[
  {slug:"mumbai",name:"Mumbai",country:null,country_code:null,is_active:true},
  {slug:"mumbai-in",name:"Mumbai",country:"India",country_code:"IN",is_active:true,media_rights_verified:false,source_name:null,source_url:null,description:"Unreviewed imported description"},
  {slug:"london-ca",name:"London",country:"Canada",country_code:"CA",is_active:true,media_rights_verified:false,source_name:null,source_url:null}
 ];
 const calls=[];
 const fakeDb={from(table){
  assert.equal(table,"destinations");
  const filters={};
  const q={select(){return q;},eq(field,value){filters[field]=value;return q;},limit(n){assert.equal(n,2);return q;},async abortSignal(signal){assert.equal(signal.aborted,false);calls.push({...filters});return {data:rows.filter(r=>Object.entries(filters).every(([key,value])=>r[key]===value)).slice(0,2),error:null};}};
  return q;
 }};
 const stubs={
  "react/jsx-runtime":{},react:{cache:fn=>fn},
  "next/cache":{unstable_cache:fn=>fn},"next/image":{},"next/link":{},"next/navigation":{notFound(){throw Error("NOT_FOUND");}},
  "@supabase/supabase-js":{createClient:()=>fakeDb},
  "@/data/destinations":data,"@/data/blogs":{blogs:[]},
  "@/lib/destinations/country":identity,"@/lib/destinations/identity-lookup":resolver,"@/lib/destinations/geography":geo,
  "@/lib/seo/site":{isPublicLaunch:()=>true},"@/lib/seo/large-sitemaps":{isIndexableDestination:()=>false}
 };
 for(const match of read("src/app/destinations/[slug]/page.tsx").matchAll(/from "([^"]+)"/g)){if(!(match[1] in stubs))stubs[match[1]]={};}
 const route=loadTenderTs("src/app/destinations/[slug]/page.tsx",stubs,{process:{env:{NEXT_PUBLIC_SUPABASE_URL:"fixture",NEXT_PUBLIC_SUPABASE_ANON_KEY:"fixture"}}});
 const meta=(slug,country)=>route.generateMetadata({params:Promise.resolve({slug}),searchParams:Promise.resolve({country})});
 const a=await meta("mumbai","India"),d=await meta("mumbai-in","India");
 assert.equal(a.alternates.canonical,"/destinations/mumbai?country=India");
 assert.equal(d.alternates.canonical,a.alternates.canonical);
 assert.equal(a.robots.index,true);assert.equal(d.robots.index,true);
 assert.match(a.description,/Explore Mumbai/);assert.doesNotMatch(a.description,/Unreviewed imported/);
 assert.deepEqual(calls.slice(0,2),[{slug:"mumbai",is_active:true,country:"India"},{slug:"mumbai-in",is_active:true,country:"India",country_code:"IN"}]);
 const missing=await meta("mumbai","Canada");assert.equal(missing.robots.index,false);assert.equal(missing.alternates,undefined);
 const unapproved=await meta("london","Canada");assert.equal(unapproved.robots.index,false);
 assert.equal(unapproved.alternates.canonical,"/destinations/london?country=Canada");
});
