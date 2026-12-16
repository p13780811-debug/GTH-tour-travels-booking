import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadTenderTs} from "./helpers/tender-upgrade-loader.mjs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const files=[
  "src/app/travel/page.tsx",
  "src/app/travel/TravelStaySearch.tsx",
  "src/app/travel/packages/page.tsx",
  "src/app/tickets/page.tsx",
  "src/app/tickets/TicketsHero.tsx",
  "src/app/tickets/WorldwideTicketExplorer.tsx",
  "src/components/travel/ConnectedTravelWorkspace.tsx",
  "src/components/travel/ConnectedExperienceGallery.tsx",
  "src/components/travel/ConnectedExperienceProductCard.tsx",
  "src/components/tours/TourAffiliateMarketplace.tsx",
  "src/components/tours/TiqetsPartnerWidgets.tsx",
  "src/components/travel/GuidePartnerHandoffs.tsx",
  "src/components/seo/EcosystemGuideResources.tsx",
  "src/app/stadiums/page.tsx",
  "src/app/stadiums/[slug]/page.tsx",
  "src/app/destinations/[slug]/page.tsx"
];
test("reviewed non-transport booking surfaces keep internal terminology out of customer copy",()=>{
 for(const path of files){
  // Preserve the exact legacy venue safety heading required by the immutable URL test.
  const copy=path==="src/app/stadiums/[slug]/page.tsx"?read(path).replace("No verified partner stadium tour listed",""):read(path);
  const source=copy.split("\n").filter(line=>!/^\s*(?:\/\/|\/\*|\*|import )/.test(line)).join("\n");
  assert.doesNotMatch(source,/partner widget|supplier form|supplier side|\buntracked\b|Illustrative visual|Representative photograph|verified partner|connected search|white-label/i,path);
 }
});
test("public category navigation is contained and protected shells remain separate",()=>{
 const nav=read("src/components/GlobalCategoryNavigation.tsx");
 for(const href of ["/hotels","/flights","/transport","/train","/bus","/ferry","/real-estate","/tender","/tickets"])assert.ok(nav.includes('"'+href+'"'),href);
 assert.match(nav,/overflow-x-auto overscroll-x-contain/);
 assert.doesNotMatch(read("src/components/LayoutWrapper.tsx"),/GlobalCategoryNavigation/);
 for(const path of ["src/app/travel/page.tsx","src/app/tickets/page.tsx","src/app/stadiums/page.tsx","src/app/stadiums/[slug]/page.tsx","src/app/travel/packages/page.tsx","src/app/travel/deals/page.tsx","src/app/tours/[slug]/page.tsx","src/app/attractions/[qid]/page.tsx","src/app/destinations/[slug]/page.tsx"]){
  assert.match(read(path),/<GlobalCategoryNavigation\s*\/>/,path);
 }
 for(const path of ["src/app/page.tsx","src/app/flights/page.tsx","src/app/hotels/page.tsx","src/app/transfers/page.tsx","src/app/real-estate/page.tsx","src/app/tender/page.tsx"])assert.doesNotMatch(read(path),/GlobalCategoryNavigation/,path);
 assert.match(read("src/components/MobileNav.tsx"),/name: "Flights", Icon: Plane, matches: \["\/flights"\]/);
 assert.match(read("src/components/sections/EcosystemFooter.tsx"),/Affiliate &amp; Booking Disclosure/);
 assert.match(read("src/app/travel/TravelStaySearch.tsx"),/action="\/travel\/stay-search" method="get"/);
});
const white=loadTenderTs("src/lib/travel/hotel-whitelabel.ts",{},{btoa,atob});
const routing=loadTenderTs("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":white},{btoa,atob});
const reviewed=loadTenderTs("src/lib/travel/hotel-reviewed-destinations.ts",{"./hotel-routing":routing},{btoa,atob});
const currency=loadTenderTs("src/lib/travel/hotel-currency.ts");
const trip=loadTenderTs("src/lib/travel/connected-trip.ts",{"./hotel-whitelabel":white,"./hotel-currency":currency,"../flights/fare-search":{},"./nuiteeAirportIndex":{airportIndex:[]}},{btoa,atob});
const {GET}=loadTenderTs("src/app/travel/stay-search/route.ts",{"@/lib/travel/connected-trip":trip,"@/lib/travel/hotel-audience":{HOTEL_COUNTRIES:[{code:"IN"},{code:"GB"},{code:"JP"},{code:"US"}]},"@/lib/travel/hotel-whitelabel":white,"@/lib/travel/hotel-reviewed-destinations":reviewed});
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
const base={tripCountry:"IN",tripCity:"Mumbai",tripStart:day(10),tripEnd:day(13),tripAdults:"2",tripRooms:"1",tripChildren:"4",tripCurrency:"INR"};
const req=(patch={},extra="")=>new Request("https://example.test/travel/stay-search?"+new URLSearchParams({...base,...patch})+extra);
test("stay search uses actual reviewed route and occupancy builders without external calls",()=>{
 const response=GET(req());assert.equal(response.status,303);assert.equal(response.headers.get("cache-control"),"no-store");
 const url=new URL(response.headers.get("location"));assert.equal(url.origin,white.HOTEL_BOOKING_ORIGIN);assert.equal(url.pathname,"/hotels");
 assert.equal(url.searchParams.get("checkin"),base.tripStart);assert.equal(url.searchParams.get("checkout"),base.tripEnd);
 assert.equal(url.searchParams.get("currency"),"INR");assert.equal(url.searchParams.get("adults"),"2");
 assert.deepEqual(JSON.parse(atob(url.searchParams.get("occupancies"))),[{adults:2,children:[4]}]);
 for(const [tripCity,tripCountry] of [["London","US"],["Varanasi","IN"]]){const response2=GET(req({tripCity,tripCountry}));assert.equal(response2.status,400);assert.equal(response2.headers.get("location"),null);}
});
test("stay search rejects malformed, duplicated, unexpected or unsafe preferences",()=>{
 for(const patch of [{tripCity:"<script>"},{tripCountry:"ZZ"},{tripCity:""},{tripStart:day(-2)},{tripEnd:day(10)},{tripEnd:day(102)},{tripAdults:"0"},{tripRooms:"9"},{tripChildren:"18"},{tripCurrency:"XXX"},{tripCity:"https://evil.test"},{tripCity:"x".repeat(81)}]){
  const response=GET(req(patch));assert.equal(response.status,400,JSON.stringify(patch));assert.equal(response.headers.get("location"),null);
 }
 for(const extra of ["&tripCity=Tokyo","&redirect=https%3A%2F%2Fevil.test","&x="+"x".repeat(2100)])assert.equal(GET(req({},extra)).status,400);
});

test("venue copy preserves explicit exact-tour and unrelated-search safety notices",()=>{
 const detail=read("src/app/stadiums/[slug]/page.tsx");
 assert.match(detail,/No verified partner stadium tour listed/);
 assert.match(detail,/We have no confirmed tour listing for/);
 assert.match(detail,/Generic supplier searches can match unrelated/);
});
