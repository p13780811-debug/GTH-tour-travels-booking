import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const home=read("src/app/page.tsx");
const flagship=read("src/components/home/FlagshipHome.tsx");
const proof=read("src/components/home/HomeCapabilityProof.tsx");
const css=read("src/components/home/FlagshipHome.module.css");

test("flagship remains the approved cinematic home and brand has full crawler-readable text",()=>{
 assert.match(home,/return <FlagshipHome \/>/);
 assert.match(flagship,/<HomepageHero countries=\{HOTEL_COUNTRIES\}/);
 assert.match(read("src/components/home/HomepageHero.tsx"),/className=\{styles\.marketHero\}/);
 assert.match(flagship,/BrandVideo name="logo-motion"/);
 assert.match(flagship,/className=\{styles\.pillars\}/);
 assert.match(flagship,/className=\{styles\.cityFooter\}/);
 assert.match(flagship,/<h1 className=\{styles\.brand\} id="flagship-heading" aria-label="GTH PRO">/);
 assert.ok(flagship.includes('brandGold}>PRO</span><BrandGlobe />'));
 assert.doesNotMatch(flagship,/<span className="sr-only">O<\/span>/);
 assert.match(flagship,/import HomeCapabilityProof from "\.\/HomeCapabilityProof"/);
 assert.match(flagship,/<HomeCapabilityProof \/>/);
 assert.ok(flagship.indexOf("<HomeCapabilityProof />")>flagship.indexOf('className={styles.pillars}'));
 assert.ok(flagship.indexOf("<HomeCapabilityProof />")<flagship.indexOf('className={styles.capabilities}'));
});

test("public capability proof is server-rendered semantic HTML with grounded feature links",()=>{
 assert.doesNotMatch(proof,/"use client"|useEffect|useState|fetch\(|setInterval|<script|iframe|dangerouslySetInnerHTML/);
 assert.match(proof,/<section className=\{styles\.proofSection\}/);
 assert.match(proof,/aria-labelledby="gth-public-capabilities"/);
 assert.match(proof,/Four connected platforms\. Real tools and searchable public pages\./);
 for(const label of ["Real Estate","Travel","Tender","Worldwide Tickets"]){
   assert.ok(proof.includes('title: "'+label+'"'),"Missing platform: "+label);
 }
 const urls=[...proof.matchAll(/href: "(\/[^"]+)"/g)].map(x=>x[1]);
 const expected=[
   "/real-estate","/real-estate/registry","/real-estate/tools",
   "/flights","/hotels","/tours","/destinations",
   "/tender","/tender/services","/partners",
   "/tickets","/stadiums","/blog?category=Tickets#journal"
 ];
 assert.deepEqual(urls,expected);
 for(const url of urls){
   const parsed=new URL(url,"https://www.gthproglobal.com");
   assert.ok(existsSync(new URL("../src/app"+parsed.pathname+"/page.tsx",import.meta.url)),"Non-existent feature route: "+url);
   if(url.includes("Tickets"))assert.equal(parsed.searchParams.get("category"),"Tickets");
 }
 assert.match(proof,/href=\{href\} key=\{href\} prefetch=\{false\}/);
 assert.match(proof,/href="\/mega-aggregator" prefetch=\{false\}/);
 assert.doesNotMatch(proof,/\/admin|\/api|\/app\/|\/search|\/tender\/assistant/);
});

test("no fake live metrics, provider guarantees, security internals or new database load",()=>{
 assert.doesNotMatch(proof,/100% ISR|sub.50|verified active paths|185,000|185000|12,000|12000|perfect score|guaranteed booking|guaranteed results/i);
 assert.doesNotMatch(proof,/service[_-]role|SUPABASE|secret|NEXT_PUBLIC_|access[_-]token|database shard|API key/i);
 assert.match(proof,/Check current prices and availability with the booking provider/);
 assert.match(proof,/confirm deadlines and eligibility with the issuing authority/);
 assert.match(home,/property research, public tender opportunities and events/);
 assert.match(read("src/lib/seo/brand-copy.ts"),/research property, find public tenders/);
});

test("capability surfaces inherit central Day/Night tokens outside the approved cinematic hero",()=>{
 for(const selector of [".proofSection",".proofInner",".proofGrid",".proofCard",".proofLink",".proofFooter"]){
   assert.ok(css.includes(selector),selector);
 }
 assert.match(css,/\.proofSection \{[\s\S]*?background: var\(--bg\)/);
 assert.match(css,/\.proofCard \{[\s\S]*?border: 1px solid var\(--border\)/);
 assert.match(css,/\.proofLink \{[\s\S]*?color: var\(--text\)/);
 assert.match(css,/@media \(max-width: 680px\) \{\s*\.proofSection/);
 assert.doesNotMatch(proof,/style=\{|<style/);
 const shared=read("src/app/globals.css");
 assert.ok(shared.includes(".gth-btn-gold"));
});
