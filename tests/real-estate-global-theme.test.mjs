import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import postcss from 'postcss';

const require=createRequire(import.meta.url);
const styles=new Proxy({},{get:(_target,key)=>String(key)});
function load(path,extra={}){
 const exports={};
 const js=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('exports','require',js)(exports,name=>name in extra?extra[name]:name.endsWith('.module.css')?{default:styles}:require(name));
 return exports;
}
const link={default:({children,...props})=>React.createElement('a',props,children)};
const buyer=load('src/lib/real-estate/buyer-leads.ts');
const apiResponse=load('src/lib/api-response.ts');
const buttons=html=>[...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(match=>match[0]);
function findButton(tags,text){
 const tag=tags.find(tag=>tag.includes(text));
 assert.ok(tag,`Missing button: ${text}`);
 return tag;
}
function globalCta(tag){
 assert.match(tag,/<button\b[^>]*class="[^"]*\bgth-btn\b/);
}
function neutralControl(tag){
 assert.doesNotMatch(tag,/<button\b[^>]*class="[^"]*\bgth-btn\b/);
}

test('all marketplace categories remain visible as neutral filter selections, not conversion buttons',()=>{
 const {default:Filters}=load('src/components/real-estate/DiscoveryFilters.tsx',{'./RegionSearch':{default:()=>null}});
 const html=renderToStaticMarkup(React.createElement(Filters,{expanded:true,onApply(){}}));
 const tags=buttons(html);
 assert.equal(tags.length,8); // All, five inventory types, Apply and Reset
 for(const name of ['All property categories','Apartment','Villa','Commercial','Penthouse','Individual plot']){
  neutralControl(findButton(tags,name));
  assert.ok(html.includes(name));
 }
 globalCta(findButton(tags,'Apply filters'));
 neutralControl(findButton(tags,'Reset filters'));
 assert.doesNotMatch(html,/overflow-[xy]-auto|max-h-|line-clamp/);
 assert.match(html,/aria-pressed="true"/);
});

test('hero purpose tabs stay neutral; the floating search keeps its branded CTA',()=>{
 const {default:Hero}=load('src/components/real-estate/ExplorerHero.tsx',{'next/link':link,'./HeroMedia':{default:()=>null,HeroPhotoCredits:()=>null}});
 const html=renderToStaticMarkup(React.createElement(Hero,{query:'',onQuery(){},onSearch(){},loading:false,intent:'',onIntent(){}}));
 const tags=buttons(html);
 assert.equal(tags.length,8); // Six purpose tabs, the floating search CTA and the existing budget/filter control.
 for(const label of ['Buy','Rent','New Launches','Commercial','Plots','Registry Lookup','Budget &amp; all filters'])neutralControl(findButton(tags,label));
 globalCta(findButton(tags,'Explore properties'));
 assert.match(html,/aria-label="Property search purpose"/);
});

test('the compact property workspace retains neutral controls and both source dialogs',()=>{
 const page=readFileSync('src/app/real-estate/page.tsx','utf8');
 const work=page.split('<section aria-label="Property search workspace"')[1].split('</section>')[0];
 assert.match(work,/^ className="gth-glass /);
 assert.match(work,/<MarketBar embedded/);
 for(const label of ['Registered projects','Sale & rental offers','Ranking explained','Source &amp; review status']){
  neutralControl(findButton(buttons(work),label));
 }
 assert.match(work,/showInfo\("ranking"\)/);
 assert.match(work,/showInfo\("verification"\)/);
 assert.match(work,/<details className="min-w-0">\s*<summary[^>]*>[\s\S]*?Micro-markets<\/summary>/);
 assert.doesNotMatch(work,/Share buyer requirement|aria-label="Quick property filters".*overflow-x-auto/);
 assert.match(page,/Share buyer requirement<\/Link>/);
 assert.match(page,/primaryAction=\{buyerRequirement\}/);
 assert.match(page,/href="\/real-estate\/post-property" aria-label="List your property \/ Developer partner"/);
});

test('buyer enquiry modes are tabs, submit is the real CTA, and consent stays required',()=>{
 const {default:Modal}=load('src/components/property/LeadModal.tsx',{'next/link':link,'@/lib/real-estate/buyer-leads':buyer,'@/lib/api-response':apiResponse,'./PropertyDialog':{default:({children})=>React.createElement('section',{role:'dialog'},children)}});
 const html=renderToStaticMarkup(React.createElement(Modal,{property:{id:1,title:'Registered project',slug:'registered-project'},initialIntent:'pricing_enquiry',onClose(){}}));
 const tags=buttons(html);
 assert.equal(tags.length,4);
 for(const label of ['Price breakup','Brochure &amp; plans','Site visit'])neutralControl(findButton(tags,label));
 globalCta(findButton(tags,'Send project enquiry'));
 assert.match(html,/<input(?=[^>]*name="consent")(?=[^>]*required)[^>]*>/);
 assert.match(html,/aria-label="Enquiry type"/);
});

test('scoped Real Estate control styling uses existing global theme tokens and preserves full-height sidebar',()=>{
 const css=postcss.parse(readFileSync('src/components/real-estate/Explorer.module.css','utf8'));
 const selectors=new Map();
 css.walkRules(rule=>{
  const defs=[];rule.walkDecls(d=>defs.push([d.prop,d.value]));
  selectors.set(rule.selector,defs);
  if(rule.selector==='.sidebar'){
   for(const [property,value] of defs){
    if(property==='position')assert.equal(value,'static');
    if(property==='max-height')assert.equal(value,'none');
    if(property==='overflow')assert.equal(value,'visible');
   }
  }
 });
 for(const selector of ['.searchIntent button','.searchIntent button[aria-pressed=true]','.iconButton','.save','.rank']){
  assert.ok(selectors.has(selector),`Missing scoped neutral control rule: ${selector}`);
 }
 assert.ok(selectors.get('.searchIntent button[aria-pressed=true]').some(([p,v])=>p==='border-bottom-color'&&v==='var(--gold)'));
 const global=postcss.parse(readFileSync('src/app/globals.css','utf8'));
 for(const selector of ['.gth-btn','.gth-btn-gold']){
  const declarations=[];global.walkRules(selector,r=>r.walkDecls(d=>declarations.push([d.prop,d.value])));
  assert.ok(declarations.some(([p,v])=>p==='background'&&v==='var(--btn-bg)'));
  assert.ok(declarations.some(([p,v])=>p==='color'&&v==='var(--btn-text)'));
 }
});

test('real estate header and footer provide direct routes to the three-pillar ecosystem',()=>{
 const {default:RegistryHeader,MarketplaceHeader:Header}=load('src/components/real-estate/EstateHeader.tsx',{'next/link':link,'next/navigation':{usePathname:()=>'/real-estate'},'@/components/brand/BrandVideo':{default:()=>null},'@/components/ThemeToggle':{default:()=>null}});
 const official=load('src/lib/social-links.ts');
 const socials=load('src/components/sections/OfficialSocialLinks.tsx',{'@/lib/social-links':official});
 const {default:Footer}=load('src/components/real-estate/RealEstateFooter.tsx',{'./EstateAnalyticsConsent':load('src/components/real-estate/EstateAnalyticsConsent.tsx'),'@/components/sections/OfficialSocialLinks':socials,'next/link':link});
 const lookup=renderToStaticMarkup(React.createElement(RegistryHeader));
 assert.match(lookup,/href="\/"/);
 assert.doesNotMatch(lookup,/post-property|listing=|claim-project|workspace|tools/);
 for(const Component of [Header,Footer]){const html=renderToStaticMarkup(React.createElement(Component));for(const href of ['/','/travel','/tender'])assert.ok(html.includes(`href="${href}"`),`Missing platform route ${href}`);}
 const header=renderToStaticMarkup(React.createElement(Header));assert.match(header,/aria-label="GTH PRO platforms"/);assert.match(header,/aria-current="location"/);
 for(const href of ['/real-estate/workspace','/real-estate/worldwide','/real-estate/tools','/real-estate/saved','/real-estate?listing=buy','/real-estate?listing=rent'])assert.ok(header.includes(`href="${href}"`),href);
 assert.match(header,/<div class="[^"]*hidden[^"]*min-\[1280px\]:block[^"]*"><nav aria-label="GTH PRO platforms" class="gth-glass /);
 assert.match(header,/<button[^>]+aria-controls="estate-menu"/);
 assert.doesNotMatch(header,/id="estate-menu"/);
 const footer=renderToStaticMarkup(React.createElement(Footer));
 for(const href of ['/privacy-policy','/privacy-policy#cookies','/privacy-policy#property-analytics','/terms-and-conditions','/refund-policy','/affiliate-disclosure','/verification','/contact']){
  assert.ok(footer.includes(`href="${href}"`),href);
  assert.ok(existsSync(`src/app${href.split('#')[0]}/page.tsx`),`Missing policy route ${href}`);
 }
 assert.match(readFileSync('src/app/privacy-policy/page.tsx','utf8'),/id="cookies"/);
 assert.doesNotMatch(footer,/Optional property view measurement|estate-footer-data/);
 const privacy=readFileSync('src/app/privacy-policy/page.tsx','utf8');
 const terms=readFileSync('src/app/terms-and-conditions/page.tsx','utf8');
 assert.match(privacy,/id="property-enquiries"/);
 assert.match(privacy,/id="property-analytics"[\s\S]*?<EstateAnalyticsConsent \/>/);
 assert.match(privacy,/do not automatically forward your contact details/);
 assert.match(terms,/id="property-information"/);
 assert.match(terms,/does not confirm title, ownership/);
 assert.match(terms,/cannot be excluded under applicable law/);
 for(const {href,id,title} of official.GTH_OFFICIAL_SOCIAL_LINKS){
  assert.ok(footer.includes(`href="${href.replaceAll('&','&amp;')}"`),href);
  assert.ok(footer.includes(`aria-label="${title}"`),title);
  assert.ok(footer.includes(`/images/footer-social-brands.svg#${id}`),id);
 }
 assert.equal((footer.match(/rel="noopener noreferrer me"/g)||[]).length,4);

});

test('cross-pillar promotions are labelled in-house and link to real platform routes',()=>{
 const {default:Promotions}=load('src/components/real-estate/EcosystemPromotions.tsx',{'next/link':link,'next/image':{default:({src,alt})=>React.createElement('img',{src,alt})}});
 const html=renderToStaticMarkup(React.createElement(Promotions));assert.match(html,/In-house promotion/);
 for(const href of ['/travel','/tender','/hotels','/tours','/activities'])assert.ok(html.includes(`href="${href}"`));
 assert.match(html,/travel destination brand visual/);assert.match(html,/infrastructure brand visual/);
 assert.doesNotMatch(html,/RealEstateListing|OfferCatalog|SoldOut|InStock/);
});
