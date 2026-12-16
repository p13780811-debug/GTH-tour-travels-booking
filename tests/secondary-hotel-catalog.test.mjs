import test from "node:test";
import assert from "node:assert/strict";
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs";
const bounds=load("src/lib/travel/hotel-geo-bounds.ts");
const core=load("src/lib/travel/nuitee-hotel-content-core.ts",{"./hotel-geo-bounds":bounds});
test("secondary batch cache coalesces destinations, never calls supplier or Core, keeps supplier date stale",async()=>{
 let now=Date.parse("2026-12-10T00:00:00Z"),calls=0,fail=false;
 class Clock extends Date{static now(){return now;}}
 const runtime={NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED:"true",NEXT_PUBLIC_SUPABASE_URL:"https://core.supabase.co"};
 const lib=load("src/lib/travel/secondary-hotel-catalog.ts",{"server-only":{},"next/cache":{unstable_cache:(fn,keys,options)=>{assert.deepEqual(Array.from(keys),["gth-secondary-hotel-catalog-v1"]);assert.equal(options.revalidate,604800);return fn;}},"../supabase/travel-public-config":{configuredTravelPublicDb:()=>({url:"https://travel.supabase.co",key:"sb_publishable_fixture"})}},{Date:Clock,process:{env:runtime},fetch:async(url,init)=>{calls++;assert.equal(url.origin,"https://travel.supabase.co");assert.equal(url.pathname,"/rest/v1/gth_hotel_content_snapshots");assert.equal(init.headers.apikey,"sb_publishable_fixture");return fail?new Response(null,{status:503}):Response.json([{country_code:"IN",city_key:"kolkata",city:"Kolkata",checked_at:"2026-11-30T00:00:00Z",profiles:[{id:"lp12345",name:"Fixture hotel",city:"Kolkata",country:"IN",image:"https://images.example.com/hotel.jpg"}]}]);}});
 const get=(country,city)=>lib.getSecondaryHotelSnapshot(country,city,core.hotelContentScope,core.parseNuiteeHotels);
 const result=await Promise.all(Array.from({length:25},(_,i)=>get("IN",i%2?"Kolkata":"Unknown city "+i)));
 assert.equal(calls,1);assert.equal(result[1].items.length,1);assert.equal(result[1].stale,true);assert.equal(result[0],null);
 now+=604800001;fail=true;assert.equal((await get("IN","Kolkata")).items.length,1);assert.equal(calls,2);
 await get("IN","Kolkata");assert.equal(calls,2);
 now+=86400001;fail=false;assert.equal((await get("IN","Kolkata")).stale,true);assert.equal(calls,3);
 runtime.NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED="false";assert.equal(await get("IN","Kolkata"),null);assert.equal(calls,3);
});

test("protected Worker reads the existing public snapshot without Next cache and reuses fulfilled data",async()=>{
 let calls=0;
 const lib=load("src/lib/travel/secondary-hotel-catalog.ts",{"server-only":{},"next/cache":{unstable_cache:()=>{throw Error("Protected cache unavailable");}},"../supabase/travel-public-config":{configuredTravelPublicDb:()=>({url:"https://travel.supabase.co",key:"sb_publishable_fixture"})}},{process:{env:{GTH_CLOUDFLARE_INGRESS:"1",NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED:"true",NEXT_PUBLIC_SUPABASE_URL:"https://core.supabase.co"}},fetch:async(url)=>{calls++;assert.equal(url.origin,"https://travel.supabase.co");return Response.json([{country_code:"IN",city_key:"mumbai",city:"Mumbai",checked_at:new Date(Date.now()-1000).toISOString(),profiles:[{id:"lp12345",name:"Fixture hotel",city:"Mumbai",country:"IN",image:"https://images.example.com/hotel.jpg"}]}]);}});
 for(let i=0;i<8;i++)assert.equal((await lib.getSecondaryHotelSnapshot("IN","Mumbai",core.hotelContentScope,core.parseNuiteeHotels)).items.length,1);
 assert.equal(calls,1);
});

test("one invalid secondary city cannot erase valid hotel cards from other cities",async()=>{
 const valid={country_code:"IN",city_key:"mumbai",city:"Mumbai",checked_at:new Date(Date.now()-1000).toISOString(),profiles:[{id:"lp12345",name:"Fixture hotel",city:"Mumbai",country:"IN",image:"https://images.example.com/hotel.jpg"}]};
 const lib=load("src/lib/travel/secondary-hotel-catalog.ts",{"server-only":{},"next/cache":{unstable_cache:fn=>fn},"../supabase/travel-public-config":{configuredTravelPublicDb:()=>({url:"https://travel.supabase.co",key:"sb_publishable_fixture"})}},{process:{env:{GTH_CLOUDFLARE_INGRESS:"1",NEXT_PUBLIC_GTH_TRAVEL_DB_ENABLED:"true",NEXT_PUBLIC_SUPABASE_URL:"https://core.supabase.co"}},fetch:async()=>Response.json([{...valid,city:"Other city",city_key:"wrong"},valid])});
 assert.equal((await lib.getSecondaryHotelSnapshot("IN","Mumbai",core.hotelContentScope,core.parseNuiteeHotels)).items.length,1);
 assert.equal(await lib.getSecondaryHotelSnapshot("IN","Other city",core.hotelContentScope,core.parseNuiteeHotels),null);
});
