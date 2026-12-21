import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {airportSearchMeta,airportSchema,airportQuestions,projectSearchMeta,editorialSearchMeta,detailRobots,detailText,detailDate,validEditorialSlug,compactDetailData} from "../src/lib/seo/detail-route-seo.ts";
import {safeStructuredData} from "../src/lib/seo/site.ts";
import {airportByCode} from "../src/lib/travel/nuiteeAirportDirectory.ts";
import {validPropertySlug,isIndexableProperty} from "../src/lib/real-estate/property-seo.ts";
const read=p=>readFileSync(p,"utf8");
const nmi=airportByCode("NMI");
test("NMI facts support search intent and visible FAQ without availability claims",()=>{
 const meta=airportSearchMeta(nmi);assert.match(meta.title,/^Navi Mumbai International Airport \(NMI\)/);assert.match(meta.description,/nearby airport hotels.*private airport transfers/i);
 const graph=airportSchema(nmi,"/travel/airports/nmi","/travel/airports")["@graph"];
 assert.deepEqual(graph.map(x=>x["@type"]),["Airport","BreadcrumbList","FAQPage"]);
 assert.equal(graph[0].iataCode,"NMI");assert.equal(graph[0].icaoCode,"VANM");
 assert.deepEqual(graph[2].mainEntity.map(x=>x.acceptedAnswer.text),airportQuestions(nmi).map(x=>x.answer));
 assert.equal(graph[2].mainEntity.length,4);
 assert.doesNotMatch(JSON.stringify(graph),/null|undefined|live availability/);
});
test("project metadata preserves real registered identity without claims of current approval or pricing",()=>{
 const row={title:"Oswal Heights",city:"Mumbai",rera_id:"P51800026069",developer:"Oswal Developers",location:"Location not provided",active_inventory_count:0};
 const meta=projectSearchMeta(row,true);
 assert.match(meta.title,/Oswal Heights.*Mumbai.*MahaRERA Record/);assert.match(meta.description,/P51800026069/);assert.match(meta.description,/Oswal Developers/);
 assert.doesNotMatch(meta.description,/not provided|undefined|null|approved today|guaranteed|available now/i);
 assert.doesNotMatch(projectSearchMeta({...row,rera_id:"invalid"},false).title,/MahaRERA/);
 assert.doesNotMatch(projectSearchMeta({title:"Example",city:null,developer:undefined},false).description,/null|undefined/);
});
test("editorial metadata and structured-data values are bounded and optional dates are never invented",()=>{
 const meta=editorialSearchMeta({title:"Compare flight fares",description:"Check fare conditions and baggage rules."},"Travel");
 assert.match(meta.title,/Compare flight fares/);assert.equal(meta.description,"Check fare conditions and baggage rules.");
 assert.equal(detailDate("2026-11-13"),true);assert.equal(detailDate("2026-02-30"),false);assert.equal(detailDate(undefined),false);
 assert.equal(detailText("Location not provided"),"");
 const cleaned=compactDetailData({name:"</script><script>alert(1)</script>",missing:null,other:undefined,empty:"",nested:{},valid:0});
 const json=safeStructuredData(cleaned);assert.doesNotMatch(json,/<|undefined|null|"empty"/);assert.equal(JSON.parse(json).name,"</script><script>alert(1)</script>");
});
test("preview and private index restrictions are preserved, malformed identities fail closed",()=>{
 assert.deepEqual(detailRobots(false),{index:false,follow:true});assert.deepEqual(detailRobots(true),{index:true,follow:true,"max-image-preview":"large","max-snippet":-1});
 for(const value of ["../x","foo--bar","x?foo=bar","<script>","a".repeat(161),null,undefined]){assert.equal(validEditorialSlug(value),false);assert.equal(validPropertySlug(value),false);}
 const airport=read("src/app/travel/airports/[iata]/page.tsx"),property=read("src/app/real-estate/[slug]/page.tsx"),blog=read("src/app/blog/[slug]/page.tsx");
 assert.match(airport,/if \(!airport\) notFound\(\)/);assert.match(airport,/detailRobots\(isPublicLaunch\(\)\)/);
 assert.match(property,/if \(!property\) notFound\(\)/);assert.match(property,/data-nosnippet/);assert.match(property,/"max-image-preview":"large"/);assert.match(property,/compactDetailData\(structuredData\)/);
 assert.match(blog,/validEditorialSlug\(slug\)/);assert.match(blog,/if\(!blog\)notFound\(\)/);assert.match(blog,/detailRobots\(isPublicLaunch\(\)\)/);
 assert.match(read("src/app/real-estate/[slug]/dossier/page.tsx"),/robots: \{ index: false, follow: false \}/);
 assert.match(read("src/components/real-estate/PropertyDetailClient.tsx"),/href="#recorded-details" className="gth-btn gth-btn-gold/);
 const links=read("src/app/travel/airports/[iata]/planning-links.ts");assert.match(links,/resolveRegionPartners/);assert.doesNotMatch(links,/ekta|fetch\(|API_KEY/i);
 for(const route of ["/flights","/hotels","/travel","/real-estate","/tender"])assert.ok(blog.includes('href:"'+route+'"'));
});
