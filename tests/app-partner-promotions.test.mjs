import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import ts from "typescript";

const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const registry=read("src/lib/mobile/partner-promotions.ts");
const transpiled=ts.transpileModule(registry,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {PARTNER_PROMOTION_REGISTRY:rows,PARTNER_PROMOTION_DISCLOSURE:disclosure,selectPartnerPromotions:select}=await import("data:text/javascript;base64,"+Buffer.from(transpiled).toString("base64"));
const home={site:"gth-app",surface:"home",placement:"after-primary"};
const now=Date.parse("2026-12-04T00:00:00Z");

test("Home keeps one command and short cuts before the curated statically sourced promotions",()=>{
 const page=read("src/app/app/page.tsx");
 const data=read("src/components/mobile/AppPartnerPromotions.tsx");
 assert.match(page,/<AppHomeHero\/>[\s\S]*?<MarketplaceServices\/>[\s\S]*?<AppPartnerPromotions\/>/);
 assert.match(data,/createMediaResolverSession\(\[APP_HOME_PHOTO,\.\.\.reservedPhotoUrls\]\)/);
 assert.match(data,/photo\?\.kind!=="licensed-editorial"\|\|!photo\.credit/);
 assert.match(data,/<MediaCredits/);
 assert.doesNotMatch(data,/https?:\/\/|fetch\(|iframe/);
 assert.deepEqual(select(home,now).map(x=>x.href),["/app/services/cruises","/app/services/transfers","/app/services/cars"]);
});

test("vertical, slot, transport mode and unverified arrival context fail closed",()=>{
 const arrivals={site:"gth-app",surface:"flights",placement:"after-results"};
 const market={city:"Mumbai",country:"IN",verified:true};
 assert.deepEqual(select(arrivals,now),[]);
 assert.deepEqual(select({...arrivals,market:{...market,verified:false}},now),[]);
 assert.deepEqual(select({...arrivals,market},now).map(x=>x.href),["/app/services/transfers","/app/hotels?view=booking&city=Mumbai&country=IN"]);
 assert.deepEqual(select({...arrivals,reviewDisruption:true},now).map(x=>x.href),["/app/flights#flight-extras"]);
 assert.deepEqual(select({...arrivals,site:"other",market},now),[]);
 assert.deepEqual(select({...arrivals,placement:"after-booking",market},now),[]);
 const transport={site:"gth-app",surface:"transport",placement:"after-route"};
 assert.deepEqual(select(transport,now),[]);
 assert.deepEqual(select({...transport,transportMode:"airport-transfer"},now).map(x=>x.href),["/app/services/transfers"]);
 assert.deepEqual(select({site:"gth-app",surface:"hotels",placement:"after-booking"},now).map(x=>x.href),["#hotel-booking-heading"]);
});

test("wrong-city, expired, duplicate and unknown CTA fixtures fail closed",()=>{
 const original=rows.find(row=>row.id==="trip-by-sea");
 const market={city:"Mumbai",country:"IN",verified:true};
 const fixture=[
  original,
  {...original,id:"expired",priority:99,activeUntil:"2026-12-04T00:00:00Z"},
  {...original,id:"invalid-date",priority:98,activeFrom:"2026-02-30T12:00:00Z"},
  {...original,id:"elsewhere",priority:97,market:{city:"Goa",country:"IN"}},
  {...original,id:"wrong-country",priority:96,market:{city:"Mumbai",country:"GB"}},
  {...original,id:"invalid-action",priority:95,action:"https://example.test/wrong"},
  {...original,id:"regional",priority:40,market:{city:"MUMBAI",country:"IN"}},
  {...original,id:"regional",priority:39,action:"car-rental",market:{city:"Mumbai",country:"IN"}},
 ];
 assert.deepEqual(select({...home,market},now,fixture).map(row=>row.id),["regional"]);
 assert.deepEqual(select(home,now,fixture).map(row=>row.id),[original.id]);
});

test("a readable disclosure, visible tag, and accessible navigation do not trigger autoplay",()=>{
 const rail=read("src/components/mobile/AppPromotionRail.tsx");
 const css=read("src/components/mobile/AppPromotionRail.module.css");
 assert.match(disclosure,/may earn a commission on qualifying bookings/);
 assert.match(rail,/>Promotion<\/span>/);
 assert.match(rail,/aria-describedby=\{descriptionId\}/);
 assert.match(rail,/aria-current=\{active===index/);
 assert.match(rail,/case "ArrowRight"/);
 assert.match(rail,/prefers-reduced-motion: reduce/);
 assert.doesNotMatch(rail,/setInterval|setTimeout|autoPlay|useEffect|fetch\(/);
 assert.match(css,/scroll-snap-type: x mandatory/);
 assert.match(css,/aspect-ratio: 16 \/ 9/);
 assert.match(css,/min-width: 44px; min-height: 44px/);
});

test("static placement only admits evergreen cards and points back to the in-place hotel search",()=>{
 const ctx={site:"gth-app",surface:"hotels",placement:"after-booking",evergreenOnly:true};
 const original=rows.find(row=>row.id==="app-stays");
 const current={...original,id:"dated",priority:500,activeFrom:"2026-12-03T00:00:00Z",activeUntil:"2026-12-05T00:00:00Z"};
 assert.deepEqual(select({...ctx,evergreenOnly:false},now,[original,current]).map(x=>x.id),["dated"]);
 assert.deepEqual(select(ctx,now,[original,current]).map(x=>[x.id,x.href]),[["app-stays","#hotel-booking-heading"]]);
 const layout=read("src/app/app/hotels/layout.tsx");
 const page=read("src/app/app/hotels/page.tsx");
 assert.match(page,/export const dynamic = "force-static"/);
 assert.match(layout,/\{children\}[\s\S]*<AppVerticalPromotionSlot surface="hotels"/);
 assert.match(layout,/:has\(\[data-app-hotel-search\]\)/);
 assert.doesNotMatch(layout,/searchParams|cookies\(|headers\(|force-dynamic|fetch\(/);
 const slot=read("src/components/mobile/AppVerticalPromotionSlot.tsx");
 assert.match(slot,/evergreenOnly:true/);
 assert.match(read("src/components/mobile/AppPromotionRail.tsx"),/card\.href\.startsWith\("#"\)[\s\S]*?<a href=\{card\.href\}/);
 assert.match(slot,/if\(!props.verifiedArrival&&!props.reviewDisruption\)return null/);
 assert.match(slot,/if\(!props.verifiedMode\)return null/);
});
