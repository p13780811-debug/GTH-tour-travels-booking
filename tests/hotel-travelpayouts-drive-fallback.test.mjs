import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as deepLinkFactory from "../src/lib/router/deepLinkFactory.ts";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const {hotelProviderSearchUrl}=loadTenderTs("src/lib/travel/hotel-provider-search.ts",{"../router/deepLinkFactory":deepLinkFactory});
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("Existing project-specific Travelpayouts Drive is present only once in global head",()=>{
 const shell=read("src/app/layout.tsx");
 assert.match(shell,/emrldtp\.com\/NTA0MzQy\.js\?t=504342/);
 assert.match(shell,/querySelector\('script\[src\^=/);
});

test("unmapped hotel search redirects to the existing Nuitee booking screen without guessing a supplier ID",()=>{
 const url=new URL(hotelProviderSearchUrl("Paris",{name:"Example Hotel",adults:3,currency:"INR"}),"https://gthproglobal.com");
 assert.equal(url.pathname,"/hotels");assert.equal(url.searchParams.get("city"),"Paris");assert.equal(url.searchParams.get("name"),"Example Hotel");assert.equal(url.searchParams.get("adults"),"3");assert.equal(url.searchParams.get("currency"),"INR");
});

test("GTH hotel details separate verified direct booking from Nuitee search",()=>{
 const page=read("src/app/hotels/stay/[id]/page.tsx");
 assert.ok(page.includes('href={hotel.partner}'));
 assert.ok(page.includes('Continue booking'));
 assert.ok(page.includes('Search stays'));
 assert.ok(page.includes('hotelProviderSearchUrl(hotel.city'));
 assert.ok(page.includes('exact hotel match or rate is not guaranteed'));
});
