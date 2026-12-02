import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const {encodeHotelCursor,decodeHotelCursor,hotelKeysetFilter,combineHotelOrGroups,createHotelCountCache}=loadTenderTs("src/lib/travel/hotel-read-pagination.ts");
test("cursor retains scope, page, stable name/id and sort without allowing filter injection",()=>{
 const scope=JSON.stringify(["Mumbai","IN","all"]);
 const raw=encodeHotelCursor(scope,2,"catalog",'A, B "Stay"',"node/123");
 const c=decodeHotelCursor(raw,scope,2);
 assert.equal(c.id,"node/123");assert.equal(c.name,'A, B "Stay"');
 assert.equal(decodeHotelCursor(raw,"other",2),null);
 assert.equal(decodeHotelCursor(raw,scope,3),null);
 assert.equal(decodeHotelCursor("broken",scope,2),null);
 assert.equal(encodeHotelCursor(scope,2,"catalog","name","node/1),or("),null);
 assert.match(hotelKeysetFilter(c,"source_id",true),/^name\.gt\."A, B \\"Stay\\"",and\(name\.eq\./);
 assert.match(hotelKeysetFilter(c,"source_id",false),/^name\.lt\./);
});
test("count snapshots retain zero, isolate scopes and expire without accepting failed values",()=>{
 let now=1000;
 const {createHotelCountCache}=loadTenderTs("src/lib/travel/hotel-read-pagination.ts",{},{Date:{now:()=>now}});
 const cache=createHotelCountCache();cache.set("a",0);cache.set("b",4);cache.set("c",-1);
 assert.equal(cache.get("a"),0);assert.equal(cache.get("b"),4);assert.equal(cache.get("c"),undefined);
 now+=60001;assert.equal(cache.get("a"),undefined);
});

test("independent city, country and cursor alternatives remain AND scoped",()=>{
 const groups=["city.eq.Mumbai,region.eq.Mumbai","country_code.eq.IN,extract_country_hint.eq.IN","name.gt.A,and(name.eq.A,source_id.gt.node/1)"];
 assert.equal(combineHotelOrGroups(groups),"and(or("+groups[0]+"),or("+groups[1]+"),or("+groups[2]+"))");
 assert.equal(combineHotelOrGroups([groups[0]]),groups[0]);assert.equal(combineHotelOrGroups([]),"");
});
