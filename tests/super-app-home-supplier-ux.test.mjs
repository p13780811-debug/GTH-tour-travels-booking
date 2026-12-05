import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("GTH PRO Home reuses full approved design and keeps private research, installation and all services",()=>{
 const page=read("src/app/app/page.tsx")+read("src/components/mobile/AppHomeHero.tsx");
 for(const expected of [
  "GTH PRO Home","AppDestinationRail","EcosystemUnifiedSearch appHome",
  "MarketplaceServices","MobileSupplierShowcase",
  "AppResearchQuickAccess","AppInstall",'MobileAppDashboard mode="tools" compactHome',
  // App header and Research Desk quick access own those links now.
 ])assert.ok(page.includes(expected),"Missing "+expected);
 assert.doesNotMatch(page,/loadMobileDiscovery\(\)|createClient\(|SERVICE_ROLE_KEY|NEXT_PUBLIC_.*SECRET/);
 const header=read("src/components/mobile/MobileAppHeader.tsx")+read("src/components/mobile/AppConnectedServices.tsx");
 const quick=read("src/components/mobile/AppResearchQuickAccess.tsx");
 assert.match(header,/href:"\/app\/board"/);
 assert.match(header,/href="\/app\/explore"/);
 assert.match(quick,/href="\/app\/board"/);
 assert.doesNotMatch(page,/<EcosystemHub appHome\/>|Super App/);
 assert.match(page,/GTH PRO · Global Technical Hub/);
 assert.match(read("src/components/mobile/MobileAppDashboard.tsx"),/!compactHome && <div role="tablist"/);
 assert.match(read("src/app/page.tsx"),/return <FlagshipHome \/>/);
 assert.match(read("src/components/MobileNav.tsx"),/href: "\/app", appHref: "\/app", name: "Home"/);
 assert.match(read("src/components/mobile/AppInstall.tsx"),/beforeinstallprompt/);
});
test("Home uses geo-scoped genuine Nuitee content while the existing booking SDK stays available",()=>{
 const source=read("src/components/mobile/MobileSupplierShowcase.tsx");
 const discovery=read("src/components/mobile/AppHotelDiscovery.tsx");
 const sdk=read("src/components/hotel/NuiteeHotelsListWidget.tsx");
 assert.match(source,/AppHotelDiscovery/);
 assert.match(source,/area.city/);
 assert.match(source,/area.country/);
 assert.match(discovery,/NearbyHotelDiscovery/);
 assert.match(discovery,/initialArea=/);
 assert.match(discovery,/rootMargin:"160px"/);
 assert.match(sdk,/sdk\.HotelsList\.create\(options\)/);
 assert.match(read("src/components/mobile/AppHotelBooking.tsx"),/HotelBookingExperience/);
 assert.match(read("src/components/hotel/HotelBookingExperience.tsx"),/LiteAPI.SearchBar.create/);
 assert.doesNotMatch(source,/gth-home-nuitee-mumbai|ChIJwe1EZjDG5zsRaYxkjY_tpF0|HomeHotelBookingPreview|data-gth-compact-hotel-booking|NUITEE_PRODUCTION_API_KEY|createClient\(/);
});
test("Home never substitutes a fixed-city widget or unrelated supplier inventory for a user's area",()=>{
 const home=read("src/components/mobile/MobileSupplierShowcase.tsx"),geo=read("src/lib/mobile/home-audience.ts");
 assert.match(home,/getSupplierCatalog\(\{\.\.\.selected.filters,page:String\(selected.filters.page\),city\},"\/tours",country\)/);
 assert.match(home,/getSupplierCatalog\(\{\.\.\.selected.filters,page:String\(selected.filters.page\),city\},"\/activities",country\)/);
 assert.match(home,/if\(!area.country\)return <AppAreaPrompt/);
 assert.match(home,/scope.city\?await findAppExperienceProducts\(scope,country/);
 assert.match(home,/Nearby city:/);
 assert.match(geo,/resolveHotelAudience/);
 assert.match(geo,/readMobileDestinations/);
 assert.doesNotMatch(home,/placeId=|rows=\{1\} currency="INR"|gth-home-nuitee-mumbai/);
});

test("Homepage tour/activities reuse genuine WeGoTrip source product, original photo and supplier URL",()=>{
 const home=read("src/components/mobile/MobileSupplierShowcase.tsx");
 const source=read("src/lib/tours/supplier-catalog.ts");
 const card=read("src/components/tours/SupplierTourCard.tsx");
 assert.match(home,/getSupplierCatalog\(\{\.\.\.selected.filters,page:String\(selected.filters.page\),city\},"\/tours",country\)/);
 assert.match(home,/getSupplierCatalog\(\{\.\.\.selected.filters,page:String\(selected.filters.page\),city\},"\/activities",country\)/);
 assert.match(read("src/lib/mobile/app-experience-scope.ts"),/uniqueSupplierProducts/);
 assert.match(home,/<AppSupplierExperienceCard product=\{item\} displayImage=/);
 assert.match(read("src/components/mobile/AppSupplierExperienceCard.tsx"),/<SupplierTourCard product=\{product\} displayImage=\{displayImage\}\/>/);
 assert.match(source,/normalizeSupplierProduct/);
 assert.match(card,/displayImage=product\.image/); assert.match(card,/src=\{displayImage\}/);
 assert.match(card,/href=\{product\.href\}/);
 assert.match(card,/Supplier-listed price/);
 assert.doesNotMatch(home,/faker|available today|guaranteed booking|SUPABASE_SERVICE_ROLE_KEY/i);
});
test("Native horizontal rails preserve vertical gestures and image swipe uses dominant horizontal axis",()=>{
 for(const path of [
  "src/app/mega-aggregator/EcosystemHeroCarousel.tsx",
  "src/components/mobile/MobileDiscoveryRail.tsx",
  "src/components/mobile/MobileSupplierShowcase.tsx",
 ]){
  const source=read(path);
  assert.match(source,/touch-auto/);
  assert.doesNotMatch(source,/touch-pan-x|onTouchMove|onPointerMove/);
 }
 assert.match(read("src/app/mega-aggregator/EcosystemHeroCarousel.tsx"),/Math\.abs\(dx\)<=Math\.abs\(dy\)\*1\.25/);
});
test("Existing route engines and app/search entry preserved; supplier category blog not misrouted",()=>{
 const search=read("src/app/mega-aggregator/EcosystemUnifiedSearch.tsx");
 const hub=read("src/app/mega-aggregator/EcosystemHub.tsx");
 assert.match(read("src/components/mobile/AppCommandSearch.tsx"),/action="\/app\/search" method="get"/);
 assert.match(search,/appHome\?"\/app\/search":"\/search"/);
 assert.match(search,/!appHome\|\|option\.value!=="blog"/);
 assert.match(hub,/mobileAppHref\(service\.href\)/);
 assert.match(read("src/app/app/search/page.tsx"),/resolveUniversalTarget/);
 assert.match(read("src/components/mobile/MobileAppDashboard.tsx"),/AppServiceGrid/);
});
