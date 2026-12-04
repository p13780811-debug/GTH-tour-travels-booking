import test from "node:test";
import assert from "node:assert/strict";
import {legacyAffiliateDestinations} from "../src/data/affiliateLinks.ts";
import {contextualHotelHref,contextualTourHref} from "../src/lib/router/deepLinkFactory.ts";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
test("legacy city redirects keep destination identity and reject arbitrary/prototype slugs",async()=>{
 const route=loadTenderTs("src/app/go/[slug]/route.ts",{"next/server":{NextResponse:{redirect:(url,status)=>new Response(null,{status,headers:{location:String(url)}})}},"@/data/affiliateLinks":{legacyAffiliateDestinations},"@/lib/router/deepLinkFactory":{contextualHotelHref,contextualTourHref}});
 for(const [slug,item] of Object.entries(legacyAffiliateDestinations)){
  const result=await route.GET(new Request("https://gthproglobal.com/go/"+slug),{params:Promise.resolve({slug})});
  assert.equal(result.status,303);const url=new URL(result.headers.get("location"));
  assert.equal(url.origin,"https://gthproglobal.com");assert.equal(url.searchParams.get("city"),item.city);
  assert.equal(url.pathname,item.service==="hotels"?"/hotels":"/tours");assert.match(result.headers.get("cache-control"),/no-store/);
 }
 for(const slug of ["__proto__","constructor","https://evil.test","unknown"]){
  const result=await route.GET(new Request("https://gthproglobal.com/go/test"),{params:Promise.resolve({slug})});
  assert.equal(new URL(result.headers.get("location")).pathname,"/");
 }
});
