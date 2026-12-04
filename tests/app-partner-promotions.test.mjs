import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("partner promotions stay below the native command and service shortcuts",()=>{
 const app=read("src/app/app/page.tsx");
 assert.ok(app.indexOf("<AppHomeHero/>")<app.indexOf("<MarketplaceServices/>"));
 assert.ok(app.indexOf("<MarketplaceServices/>")<app.indexOf("<AppPartnerPromotions/>"));
});

test("promotions use distinct reviewed transport categories and first-party service gateways",()=>{
 const data=read("src/components/mobile/AppPartnerPromotions.tsx");
 const gateway=read("src/lib/mobile/app-dashboard.ts");
 for(const id of ["cruises","transfers","cars"]){
  assert.ok(data.includes('href:"/app/services/'+id+'",category:"'+id+'"'));
  assert.ok(gateway.includes('id:"'+id+'"'));
 }
 assert.match(data,/createMediaResolverSession\(\[APP_HOME_PHOTO\]\)/);
 assert.match(data,/photo\?\.kind!=="licensed-editorial"\|\|!photo\.credit/);
 assert.match(data,/<MediaCredits/);
 assert.doesNotMatch(data,/https?:\/\/|fetch\(|iframe/);
});

test("promotions disclose their relationship and require an explicit action",()=>{
 const rail=read("src/components/mobile/AppPromotionRail.tsx");
 const css=read("src/components/mobile/AppPromotionRail.module.css");
 assert.match(rail,/may earn a commission on qualifying bookings/);
 assert.match(rail,/>Promotion<\/span>/);
 assert.match(rail,/aria-describedby=\{uid\+"-disclosure"\}/);
 assert.match(rail,/aria-current=\{active===index/);
 assert.match(rail,/case "ArrowRight"/);
 assert.match(rail,/prefers-reduced-motion: reduce/);
 assert.doesNotMatch(rail,/setInterval|setTimeout|autoPlay|useEffect|fetch\(/);
 assert.match(css,/scroll-snap-type: x mandatory/);
 assert.match(css,/aspect-ratio: 16 \/ 9/);
 assert.match(css,/min-width: 44px; min-height: 44px/);
});
