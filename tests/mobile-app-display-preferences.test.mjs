import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const currencies=loadTenderTs("src/lib/travel/hotel-currency.ts");
const prefs=loadTenderTs("src/lib/mobile/display-preferences.ts",{"@/lib/travel/hotel-currency":currencies});
const read=p=>readFileSync(p,"utf8");
test("display preferences validate currencies and languages without changing saved research",()=>{
 assert.deepEqual(JSON.parse(JSON.stringify(prefs.parseAppDisplay('{"currency":"USD","language":"es"}'))),{currency:"USD",language:"es"});
 for(const raw of [null,"{",'"text"','{"currency":"<script>","language":"../admin"}',"x".repeat(513)]){
  const value=prefs.parseAppDisplay(raw);assert.equal(value.currency,"INR");assert.equal(value.language,"en");
 }
 assert.equal(prefs.APP_DISPLAY_KEY,"gth.app.display.v1");
 assert.notEqual(prefs.APP_DISPLAY_KEY,"gth.app.services.v1");
 assert.notEqual(prefs.APP_DISPLAY_KEY,"gth.app.research.v1");
 for(const item of currencies.HOTEL_CURRENCY_OPTIONS)assert.equal(prefs.parseAppDisplay(JSON.stringify({currency:item.code})).currency,item.code);
});
test("every offered navigation language has the complete English label set",()=>{
 const keys=Object.keys(prefs.APP_TEXT.en).sort();
 for(const {code} of prefs.APP_LANGUAGES){assert.deepEqual(Object.keys(prefs.APP_TEXT[code]).sort(),keys);assert.ok(Object.values(prefs.APP_TEXT[code]).every(value=>typeof value==="string"&&value.length>0));}
});
test("preference pickers are device-local and never fetch FX or translation APIs",()=>{
 const picker=read("src/components/mobile/AppDisplayPicker.tsx"),hook=read("src/components/mobile/useAppDisplay.ts");
 assert.match(picker,/HOTEL_CURRENCY_OPTIONS/);assert.match(picker,/APP_LANGUAGES/);
 assert.match(hook,/useSyncExternalStore/);assert.match(hook,/localStorage\.setItem\(APP_DISPLAY_KEY/);
 assert.doesNotMatch(picker+hook,/fetch\(|createClient|setInterval|API_KEY|SERVICE_ROLE/);
 assert.match(read("src/components/mobile/AppHotelBooking.tsx"),/currency=\{currency\}/);
 assert.match(read("src/components/mobile/AppPackagePlanner.tsx"),/initialCurrency=\{currency\}/);
});
