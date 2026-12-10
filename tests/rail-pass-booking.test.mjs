import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadGroundModule} from "./helpers/connected-ground-loader.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const data=loadGroundModule("src/lib/travel/transport-console-data.ts");
const expected=[
 ["japan","Japan Rail Pass","Japan","/en-IN/activity/1420-7-day-whole-japan-rail-pass-jr-pass/"],
 ["eurail","Eurail Global Pass","Europe","/en-IN/activity/9868-eurail-global-rail-pass/"],
 ["swiss","Swiss Travel Pass","Switzerland","/en-IN/activity/11366-swiss-travel-rail-pass/"],
 ["korail","Korea Korail Pass","South Korea","/en-IN/activity/2847-korea-rail-pass-seoul/"],
];
for(const [id,name,region,path] of expected)test(name+" retains exact identity and existing product path",()=>{
 const pass=data.getRailPass(id);
 assert.equal(pass.name,name);assert.equal(pass.region,region);assert.equal(pass.path,path);
 assert.equal(data.railPassBookingHref(id),"/transport/book/pass?pass="+id);
 assert.equal(data.railPassHandoffHref(id),"/go/transport/reserve?pass="+id);
});
test("reject invalid, duplicate/array and untrusted pass values",()=>{
 for(const value of [undefined,null,"","unknown","Japan",["japan"],["japan","swiss"],"https://evil.test","japan&pass=swiss"])assert.equal(data.getRailPass(value),undefined);
});
test("cards and selected workspace use the catalog identity without stale journey parameters",()=>{
 const landing=read("src/components/travel/TransportMarketplaceLanding.tsx"),page=read("src/app/transport/page.tsx");
 assert.ok(landing.includes('passId:pass.id'));
 assert.ok(landing.includes('card.passId?railPassBookingHref(card.passId):transportBookingHref'));
 assert.ok(landing.includes('railPassHandoffHref(pass.id)'));
 assert.ok(page.includes('getRailPass(raw.pass)'));
 assert.ok(page.includes('raw.pass!==undefined&&!selectedPass)notFound()'));
 assert.ok(page.includes('data-rail-pass={selectedPass.id}'));
 assert.ok(page.includes('railPassHandoffHref(selectedPass.id)'));
});
