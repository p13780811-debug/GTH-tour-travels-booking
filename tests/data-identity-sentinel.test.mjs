import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const identity=loadTenderTs("src/lib/destinations/country.ts");
const links=loadTenderTs("src/lib/destinations/detail-link.ts",{"./country":identity});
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
 for(const s of [mobile,web]){assert.match(s,/resolveDestinationRow/);assert.match(s,/\.eq\("country",\s*country(?:Filter)?\)/);assert.match(s,/\.limit\(2\)/);}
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

test("exact lookup then verified country suffix, never unfiltered or ambiguous fallback",async()=>{
 const calls=[];const record={slug:"mumbai-in",country:"India",country_code:"IN"};
 const read=async(...args)=>{calls.push(args);return args[0]==="mumbai-in"?[record]:[];};
 assert.equal((await identity.resolveDestinationRow("mumbai","India",read)).row,record);
 assert.deepEqual(calls,[["mumbai","India"],["mumbai-in","India","IN"]]);
 calls.length=0;assert.equal((await identity.resolveDestinationRow("mumbai","Canada",read)).status,"missing");
 assert.deepEqual(calls,[["mumbai","Canada"],["mumbai-ca","Canada","CA"]]);
 calls.length=0;assert.equal((await identity.resolveDestinationRow("mumbai","",read)).status,"missing");assert.equal(calls.length,1);
 assert.equal((await identity.resolveDestinationRow("mumbai","India",async()=>[{slug:"mumbai",country:"India"},{slug:"mumbai",country:"India"}])).status,"ambiguous");
 assert.equal((await identity.resolveDestinationRow("mumbai","India",async(slug)=>slug==="mumbai"?[]:[{...record,country_code:"CA"}])).status,"ambiguous");
 await assert.rejects(identity.resolveDestinationRow("mumbai","India",async()=>{throw Error("source outage")}));
 const chile=identity.destinationCountrySuffix("santiago","Chile");
 assert.equal(chile?.slug,"santiago-cl");assert.equal(chile?.code,"CL");
 const multiWord=[];await identity.resolveDestinationRow("new-york","United States",async(...args)=>{multiWord.push(args);return [];});
 assert.deepEqual(multiWord,[["new-york","United States"],["new-york-us","United States","US"],["new-york-city","United States","US"],["new-york-city-us","United States","US"]]);
 assert.equal(identity.destinationCountrySuffix("mumbai-in","India"),null);
 assert.equal(identity.destinationCountrySuffix("city","Unknown Country"),null);
});

test("one-round-trip country-qualified lookup preserves exact precedence and rejects ambiguity",async()=>{
 const exact={slug:"mumbai",country:"India",country_code:"IN"},suffix={slug:"mumbai-in",country:"India",country_code:"IN"};
 let calls=0;
 const run=rows=>identity.resolveDestinationRowBatched("mumbai","India",async(slugs,country)=>{calls++;assert.equal(slugs.join(","),"mumbai,mumbai-in");assert.equal(country,"India");return rows;});
 assert.equal((await run([suffix])).row,suffix);assert.equal(calls,1);
 assert.equal((await run([suffix,exact])).row,exact);assert.equal(calls,2);
 assert.equal((await run([exact,exact,suffix])).status,"ambiguous");
 assert.equal((await run([suffix,suffix])).status,"ambiguous");
 assert.equal((await run([{...suffix,country_code:"CA"}])).status,"missing");
 await assert.rejects(run([{...suffix,country:"Canada"}]));
 await assert.rejects(run([exact,exact,exact,suffix,suffix]));
 await assert.rejects(identity.resolveDestinationRowBatched("mumbai","India",async()=>{throw Error("source unavailable")}));
});
