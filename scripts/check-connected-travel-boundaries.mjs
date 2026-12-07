import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
const baseline="b514a681de7fdda24a21245d8cbfac485b9ad4c3";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8"});
// The Cloudflare migration is a cumulative multi-feature PR, not a hotel-only PR.
// Its exact previously audited source tree is pinned; only these two guard
// implementations may differ. Any further application/config change fails closed.
const migrationScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&
 process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="infra/cloudflare-preflight-20261125";
const migrationSnapshot="defe4cb6d1623dc9838d9868daab1bdf0537209c";
if(migrationScope){
 git("merge-base","--is-ancestor",migrationSnapshot,"HEAD");
 const guardFiles=new Set(["scripts/check-hotel-landing-boundaries.mjs","scripts/check-connected-travel-boundaries.mjs"]);
 const drift=[git("diff","--name-only",migrationSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")]
  .flatMap(s=>s.trim().split("\n").filter(Boolean)).filter(path=>!guardFiles.has(path));
 if(drift.length)throw Error("Migration source differs from pinned release snapshot: "+drift.join(", "));
}


/**
 * The original release's fixed historical hashes are intentionally preserved
 * below. For later PRs, require every provider and published supplier source to
 * be byte-identical to the target main branch instead of a 2026-11-09 snapshot.
 * This is a stricter non-regression comparison for today's product baseline.
 */
if(process.env.GITHUB_EVENT_NAME==="pull_request" &&
   process.env.GITHUB_HEAD_REF!=="feat/travel-connected-journey-20261109"){
 const base=migrationScope?migrationSnapshot:git("merge-base","HEAD","origin/main").trim();
 if(!/^[0-9a-f]{40}$/.test(base))throw Error("Could not verify the target main commit");
 const changed=new Set(git("diff","--name-only",base,"HEAD").trim().split("\n").filter(Boolean));



 // Flight arrival marketplace: exact owner-requested UI candidate only.
 const arrivalScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="feat/mobile-flight-arrival-marketplace-20261207"&&/^refs\/pull\/[1-9][0-9]*\/merge$/.test(process.env.GITHUB_REF||"");
 const arrivalBase="feb9e7bbfcdab6decf0be2ec684f6ec639d80da0",arrivalSnapshot="f15a892646cfe54fcceb85abef48ce2d2d7d06e7";
 const arrivalFiles=new Set(["src/app/flights/page.tsx","src/app/app/flights/page.tsx","src/components/flights/FlightPartnerComparison.tsx","src/components/mobile/MarketplacePlaceField.tsx","src/components/flights/FlightStickySearch.tsx","src/components/flights/FlightArrivalMarketplace.tsx","src/components/flights/FlightAirportHotels.tsx","src/lib/flights/arrival-marketplace.ts","tests/flight-partner-comparison.test.mjs","scripts/qa-connected-travel.mjs","src/data/worldwide-airports.json","scripts/build-worldwide-airports.mjs","src/lib/flights/worldwide-airports.server.ts","src/app/api/flights/airport/route.ts","src/app/api/flights/airport-search/route.ts","tests/worldwide-airports.test.mjs"]);
 const arrivalGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
 function matchesArrivalSnapshot(path){
  return arrivalScope&&arrivalFiles.has(path)&&git("rev-parse",arrivalSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
 }
 if(arrivalScope){
  if(git("rev-parse","origin/main").trim()!==arrivalBase||git("rev-parse","HEAD^1").trim()!==arrivalBase)throw Error("Flight marketplace base advanced; re-review candidate");
  git("merge-base","--is-ancestor",arrivalSnapshot,"HEAD^2");
  const actual=git("diff","--name-only",arrivalBase,"HEAD").trim().split("\n").filter(Boolean);
  if(actual.length!==arrivalFiles.size+arrivalGuards.size||actual.some(p=>!arrivalFiles.has(p)&&!arrivalGuards.has(p)))throw Error("Flight marketplace scope differs");
  for(const p of arrivalFiles)if(!matchesArrivalSnapshot(p))throw Error("Unreviewed flight marketplace blob: "+p);
  const drift=[git("diff","--name-only",arrivalSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
  if(drift.some(p=>!arrivalGuards.has(p)))throw Error("Unreviewed flight marketplace drift");
  git("diff","--exit-code",arrivalBase,"HEAD","--","src/app/globals.css","src/app/layout.tsx","src/middleware.ts","src/lib/router","src/lib/security","src/lib/travel","src/app/api","src/components/hotel","src/components/flights/AviasalesWhiteLabel.tsx","supabase",".github/workflows",":(exclude)src/app/api/flights/airport/route.ts",":(exclude)src/app/api/flights/airport-search/route.ts");
 }




// Shared hotel workspace: retain the existing guard, accepting only this immutable candidate.

// Owner-authorized direct property marketplace: exact, immutable reviewed source only.
// Exact owner-authorized native places transport and dead search cleanup.
const placesCorsScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/nuitee-native-places-cors-20261208";
const placesCorsSnapshot="7f0ff7570da15f14f567b627bad2e26099f05d11";
const placesCorsFiles=new Set(["scripts/qa-connected-travel.mjs","scripts/qa-hotel-landing.mjs","src/app/api/hotels/places-search/route.ts","src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/NativeHotelSearch.tsx","src/components/hotel/NuiteeHotelsListWidget.tsx","src/components/hotel/nuitee-places-transport.ts","src/components/hotel/nuitee-sdk.ts","src/components/travel/ConnectedTravelWorkspace.tsx","tests/hotel-booking-fallback-cities.test.mjs","tests/hotel-booking-intent-regression.test.mjs","tests/hotel-date-free-discovery.test.mjs","tests/hotel-integrated-handoff.test.mjs","tests/hotel-storefront-hopegoo-style.test.mjs","tests/hotels-mobile-whitelabel-width.test.mjs","tests/native-hotel-search-contract.test.mjs","tests/pr204-handoff-integrity.test.mjs","tests/super-app-home-supplier-ux.test.mjs","tests/travel-hotels-direct-handoff.test.mjs"]);
const placesCorsGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesPlacesCors(path){return placesCorsScope&&placesCorsFiles.has(path)&&git("rev-parse",placesCorsSnapshot+":"+path).trim()===git("hash-object","--",path).trim();}
if(placesCorsScope){
 git("merge-base","--is-ancestor",placesCorsSnapshot,"HEAD");
 const delta=git("diff","--name-only","origin/main","HEAD").trim().split("\n").filter(Boolean);
 if(delta.length!==placesCorsFiles.size+placesCorsGuards.size||delta.some(p=>!placesCorsFiles.has(p)&&!placesCorsGuards.has(p)))throw Error("Native places change exceeds exact scope");
 for(const p of placesCorsFiles)if(!matchesPlacesCors(p))throw Error("Unreviewed places blob: "+p);
 const drift=[git("diff","--name-only",placesCorsSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(drift.some(p=>!placesCorsGuards.has(p)))throw Error("Unexpected places scope drift");
 git("diff","--exit-code","origin/main","HEAD","--","src/app/globals.css","src/app/layout.tsx","src/middleware.ts","src/app/middleware.ts","src/lib/security","src/lib/router","src/lib/travel","src/app/hotels/direct",".github/workflows","supabase","wrangler.toml","wrangler.jsonc");
}


const directMarketplaceScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="feat/rentumi-demo-direct-handoff";
const directMarketplaceSnapshot="d923508ab32315b41a19ab1f54796be301d823aa";
const directMarketplaceFiles=new Set(["docs/direct-property-marketplace.md","scripts/qa-direct-property-marketplace.mjs","scripts/qa-hotel-landing.mjs","src/app/api/hotels/partner/direct-checkout/route.ts","src/app/hotels/direct/[id]/page.tsx","src/app/hotels/direct/page.tsx","src/app/hotels/lp242d15/page.tsx","src/app/hotels/lp655d4960/page.tsx","src/app/hotels/page.tsx","src/app/hotels/stay/[id]/page.tsx","src/components/hotel/DirectCheckoutReview.tsx","src/components/hotel/HotelReviewDashboard.tsx","src/components/hotel/NearbyHotelDiscovery.tsx","src/lib/travel/direct-property-marketplace.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/owner-direct-checkout.ts","src/lib/travel/owner-direct-properties-server.ts","src/lib/travel/rentumi-demo-handoff.ts","supabase/migrations/20261207122000_hotel_direct_booking_connections.sql","tests/direct-property-marketplace.test.mjs","tests/owner-direct-checkout.test.mjs","tests/rentumi-demo-handoff.test.mjs"]);
const directMarketplaceGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesDirectMarketplaceSnapshot(path){
 return directMarketplaceScope&&directMarketplaceFiles.has(path)&&git("rev-parse",directMarketplaceSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(directMarketplaceScope){
 git("merge-base","--is-ancestor",directMarketplaceSnapshot,"HEAD");
 const delta=git("diff","--name-only","origin/main","HEAD").trim().split("\n").filter(Boolean);
 if(delta.length!==directMarketplaceFiles.size+directMarketplaceGuards.size||delta.some(p=>!directMarketplaceFiles.has(p)&&!directMarketplaceGuards.has(p)))throw Error("Direct marketplace change exceeds exact scope");
 for(const p of directMarketplaceFiles)if(!matchesDirectMarketplaceSnapshot(p))throw Error("Unreviewed direct marketplace blob: "+p);
 const drift=[git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(drift.length)throw Error("Unexpected direct marketplace worktree drift: "+drift.join(", "));
 git("diff","--exit-code","origin/main","HEAD","--","src/app/globals.css","src/app/layout.tsx","src/app/middleware.ts","src/middleware.ts","src/components/hotel/HotelBookingExperience.tsx","src/lib/router","src/lib/security","src/app/api/hotels/booking/route.ts","src/app/api/hotels/discovery/route.ts",".github/workflows","wrangler.toml","wrangler.jsonc");
}


const hotelCountryScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/hotel-comparison-auto-country-20261207";
const hotelCountrySnapshot="51ce6447d2835ea5e1c7b7bcf14eaef136248a80";
const hotelCountryFiles=new Set(["src/components/hotel/HotelOptionSelector.tsx","src/components/mobile/MarketplacePlaceField.tsx","scripts/qa-hotel-landing.mjs"]);
const hotelCountryGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesHotelCountrySnapshot(path){
 return hotelCountryScope&&hotelCountryFiles.has(path)&&git("rev-parse",hotelCountrySnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(hotelCountryScope){
 git("merge-base","--is-ancestor",hotelCountrySnapshot,"HEAD");
 const changes=[git("diff","--name-only","origin/main","HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(changes.some(p=>!hotelCountryFiles.has(p)&&!hotelCountryGuards.has(p)))throw Error("Unexpected changes outside hotel comparison");
 for(const p of hotelCountryFiles)if(!matchesHotelCountrySnapshot(p))throw Error("Unreviewed comparison blob: "+p);
 git("diff","--exit-code","origin/main","HEAD","--","src/components/hotel/HotelBookingExperience.tsx","src/app/globals.css","src/app/hotels/HotelsLanding.module.css","src/app/api","src/lib/travel","src/lib/router","src/lib/security",".github/workflows","supabase","src/app/layout.tsx");
}

const hotelParityScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/shared-hotel-workspace-parity-20261207";
const hotelParitySnapshot="c37764b0f58b64cd94b6876358769335992eda44";
const hotelParityFiles=new Set(["scripts/qa-app-unified-journey.mjs","scripts/qa-hotel-landing.mjs","src/app/app/hotels/directory/page.tsx","src/app/app/hotels/page.tsx","src/app/hotels/page.tsx","src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/HotelsDiscoveryPlacement.tsx","tests/app-hotel-nearby-parity.test.mjs","tests/app-hotel-static-shell.test.mjs","tests/consolidated-pr204-206-207-release.test.mjs","tests/hotel-booking-intent-regression.test.mjs","tests/hotel-comparison-options.test.mjs","tests/hotel-date-free-discovery.test.mjs","tests/hotel-marketplace.test.mjs","tests/hotel-storefront-hopegoo-style.test.mjs"]);
const hotelParityGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesHotelParitySnapshot(path){
 return hotelParityScope&&hotelParityFiles.has(path)&&git("rev-parse",hotelParitySnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(hotelParityScope){
 git("merge-base","--is-ancestor",hotelParitySnapshot,"HEAD");
 const drift=[git("diff","--name-only",hotelParitySnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 // PR325 was merged after this hotel snapshot. Only its exact three non-guard
 // blobs are inherited, and they must remain identical to the current main.
 const inheritedFlightMain="9c154df55dbe43a235e25b7d68388e02a3e72a88";
 git("merge-base","--is-ancestor",inheritedFlightMain,"origin/main");
 const inheritedFlightPaths=new Set(["scripts/qa-connected-travel.mjs","src/components/flights/FlightStickySearch.tsx","tests/flight-partner-comparison.test.mjs"]);
 for(const p of inheritedFlightPaths){
  if(git("rev-parse",inheritedFlightMain+":"+p).trim()!==git("rev-parse","origin/main:"+p).trim()||
     git("rev-parse","origin/main:"+p).trim()!==git("hash-object","--",p).trim())throw Error("Inherited PR325 flight blob changed: "+p);
 }
 if(drift.some(p=>!hotelParityGuards.has(p)&&!inheritedFlightPaths.has(p)))throw Error("Unreviewed hotel parity candidate drift");
 const delta=git("diff","--name-only","origin/main","HEAD").trim().split("\n").filter(Boolean);
 if(delta.some(p=>!hotelParityFiles.has(p)&&!hotelParityGuards.has(p)))throw Error("Unrelated hotel parity changes");
 for(const p of hotelParityFiles)if(!matchesHotelParitySnapshot(p))throw Error("Hotel parity candidate blob drift: "+p);
 git("diff","--exit-code","origin/main","HEAD","--","src/app/globals.css","src/app/layout.tsx","src/app/middleware.ts","src/middleware.ts","src/app/api","src/lib/router","src/lib/security","src/lib/travel","src/data/worldwide-airports.json","supabase",".github/workflows","wrangler.toml","wrangler.jsonc");
}

 const flightHandoffScope=process.env.GITHUB_HEAD_REF==="feat/travel-flights-12go-primary-avia-fallback-20261119";
 const hotelHandoffScope=process.env.GITHUB_HEAD_REF==="fix/hotel-goa-dubai-booking-and-directory-20261119";
 const hotelDirectScope=process.env.GITHUB_HEAD_REF==="fix/travel-hotels-nuitee-direct-20261119";
 const allowedHotelFixes=new Set([
  "src/components/hotel/HotelBookingExperience.tsx",
  "src/components/hotel/HotelDiscoveryShowcase.tsx",
  "src/lib/travel/klook-hotel-search.ts",
  "src/lib/travel/connected-hotel-handoff.ts",
  "src/app/api/hotels/route.ts"
 ]);
 const worldwideScope=process.env.GITHUB_HEAD_REF==="fix/customer-booking-copy-20261201"&&process.env.GITHUB_BASE_REF==="main";
 const approvedWorldwide=new Set(["src/app/api/marketplace/geo/route.ts","src/app/api/marketplace/places/route.ts","src/components/flights/FlightJourneyServices.tsx","src/lib/travel/connected-trip.ts","src/lib/travel/marketplace-hotel-handoff.ts","src/lib/travel/marketplace-places.ts","src/lib/travel/trip-direct-affiliate.ts","src/lib/travel/worldwide-flight-handoff.ts"]);
 if(worldwideScope){for(const path of ["src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/flights/fare-search.ts","src/components/flights/AviasalesWhiteLabel.tsx"])if(changed.has(path))throw Error("Worldwide release cannot modify "+path);}
 const sentinelScope=process.env.GITHUB_HEAD_REF==="feat/deep-link-sentinel-20261201"&&process.env.GITHUB_BASE_REF==="main";
 const sentinelSnapshot="27d3de22e3953915ebc6417fd9769461c53879e9";
 const sentinelApproved=new Set([
  "src/lib/flights/fare-search.ts","src/lib/flights/partners.ts","src/lib/travel/attraction-ticket-partners.ts",
  "src/lib/travel/deals-feed.ts","src/lib/travel/hotel-provider-search.ts","src/lib/travel/marketplace-hotel-handoff.ts",
  "src/lib/travel/transferHubCatalog.ts","src/lib/travel/worldwide-flight-handoff.ts"
 ]);
 if(sentinelScope){
  git("merge-base","--is-ancestor",sentinelSnapshot,"HEAD");
  const guardFiles=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
  const drift=[git("diff","--name-only",sentinelSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean)).filter(path=>!guardFiles.has(path));
  if(drift.length)throw Error("Sentinel changes differ from reviewed snapshot: "+drift.join(", "));
  for(const path of [
   "src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx",
   "src/app/travel/page.tsx","src/app/flights/page.tsx","src/components/flights/AviasalesWhiteLabel.tsx",
   "src/components/travel/ConnectedTravelWorkspace.tsx","src/components/travel/ConnectedTravelWorkspace.module.css",
   "src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts",
   "scripts/cloudflare-shell-routing.mjs","scripts/cloudflare-public-html-cache.mjs","scripts/cloudflare-sitemap-cache.mjs"
  ])if(git("show",base+":"+path)!==readFileSync(path,"utf8"))throw Error("Sentinel cannot modify protected Travel source: "+path);
  if([...changed].some(path=>path.startsWith("src/components/hotel/")||path.startsWith("supabase/")||/^wrangler(?:\.|$)/.test(path)))throw Error("Sentinel cannot modify hotel SDK, schema or Worker bindings");
 }
const task03CanonicalScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/task-03-country-canonical-20261203";
const task03CanonicalSnapshot="6e67ea5836b1b3b2675953596c0a9b583e41276c";
const task03CanonicalPaths=new Set(["src/lib/destinations/country.ts","src/app/destinations/[slug]/page.tsx","src/lib/mobile/destination-catalog.ts","tests/data-identity-sentinel.test.mjs","tests/destination-ssr-metadata-cache.test.mjs","tests/supabase-public-read-shield.test.mjs","tests/destination-marketplace.test.mjs"]);
const task03CanonicalGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesTask03CanonicalSnapshot(path){
 if(!task03CanonicalScope)return false;
 if(task03CanonicalGuards.has(path))return true;
 if(!task03CanonicalPaths.has(path))return false;
 try{return git("rev-parse",task03CanonicalSnapshot+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
}
if(task03CanonicalScope){
 git("merge-base","--is-ancestor",task03CanonicalSnapshot,"HEAD");
 const delta=[...new Set(changed)];
 const drift=delta.filter(path=>!matchesTask03CanonicalSnapshot(path));
 if(drift.length)throw Error("TASK-03 canonical audit contains unpinned changes: "+drift.join(", "));
 const protectedPaths=new Set(["src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx","src/lib/router/deepLinkFactory.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts","src/lib/security/rate-limit.ts","src/lib/security/public-edge-cache.ts","src/lib/supabase/public-read-shield.ts","src/lib/supabase/public-client.ts"]);
 for(const path of delta)if(protectedPaths.has(path)||path.startsWith("supabase/")||path.startsWith("scripts/cloudflare-")||path.startsWith(".github/workflows/cloudflare-")||/^wrangler(?:\.|$)/.test(path)||/(?:^|\/)(?:mediaFactory\.[tj]sx?|RootLayout\.[tj]sx?)$/.test(path))throw Error("TASK-03 protected source changed: "+path);
}


 // Owner-authorized mobile-only summary visibility. Keep the desktop
 // geometry and links byte-identical; permit only these two source edits.
 const mobileSummaryScope=process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/mobile-flight-summary-visibility-20261207";
 const mobileSummaryPath="src/components/flights/FlightStickySearch.tsx";
 const mobileSummaryFiles=new Set(["src/components/flights/FlightStickySearch.tsx","tests/flight-partner-comparison.test.mjs","scripts/qa-connected-travel.mjs","scripts/check-connected-travel-boundaries.mjs"]);
 function matchesMobileSummary(path){
  if(!mobileSummaryScope||path!==mobileSummaryPath)return false;
  const original=git("show",base+":"+path);
  const anchorBefore="<div ref={anchor} style={pinned?{minHeight:pinned.height+12}:undefined}>",anchorAfter="<div ref={anchor} className=\"hidden md:block\" style={pinned?{minHeight:pinned.height+12}:undefined}>";
  const updateBefore="   frame=0;\n   const rect=header?.getBoundingClientRect();",updateAfter="   frame=0;\n   // A display:none anchor has no layout box; never reserve mobile space.\n   if(!anchor.current?.getClientRects().length){setPinned(null);setOffset(0);return;}\n   const rect=header?.getBoundingClientRect();";
  return original.split(anchorBefore).length===2&&original.split(updateBefore).length===2&&
   readFileSync(path,"utf8")===original.replace(anchorBefore,anchorAfter).replace(updateBefore,updateAfter);
 }
 if(mobileSummaryScope){
  if(changed.size!==mobileSummaryFiles.size||[...changed].some(path=>!mobileSummaryFiles.has(path))||!matchesMobileSummary(mobileSummaryPath))throw Error("Mobile flight summary differs from exact authorized scope");
 }


// Native Nuitee widget host geometry only: exact pinned application and QA blobs.
const nativeWidgetScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/nuitee-native-autocomplete-frame-20261207";
const nativeWidgetSnapshot="2344ed77159d03818a179563c03971c66c3ad215";
const nativeWidgetFiles=new Set(["src/components/hotel/HotelBookingExperience.tsx","scripts/qa-hotel-landing.mjs"]);
const nativeWidgetGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesNativeWidgetSnapshot(path){
 return nativeWidgetScope&&nativeWidgetFiles.has(path)&&git("rev-parse",nativeWidgetSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(nativeWidgetScope){
 git("merge-base","--is-ancestor",nativeWidgetSnapshot,"HEAD");
 const delta=git("diff","--name-only","origin/main","HEAD").trim().split("\n").filter(Boolean);
 if(delta.length!==4||delta.some(p=>!nativeWidgetFiles.has(p)&&!nativeWidgetGuards.has(p)))throw Error("Native widget change exceeds exact scope");
 for(const p of nativeWidgetFiles)if(!matchesNativeWidgetSnapshot(p))throw Error("Native widget candidate blob drift: "+p);
 const drift=[git("diff","--name-only",nativeWidgetSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(drift.some(p=>!nativeWidgetGuards.has(p)))throw Error("Unexpected native widget drift");
 git("diff","--exit-code","origin/main","HEAD","--","src/app/globals.css","src/app/layout.tsx","src/app/api","src/lib/router","src/lib/travel","src/lib/security","supabase",".github/workflows","wrangler.toml","wrangler.jsonc");
}

 const sensitive=[...changed].filter(path=>
  !matchesPlacesCors(path) &&
  !matchesDirectMarketplaceSnapshot(path) &&
  (path.startsWith("src/components/hotel/")||
  (path.startsWith("src/lib/travel/")&&!(flightHandoffScope&&path==="src/lib/travel/connected-trip.ts"))||
  path.startsWith("src/lib/flights/")||
  path.startsWith("src/components/flights/")||
  path.startsWith("src/app/api/")||
  path==="src/app/globals.css") &&
  !matchesTask03CanonicalSnapshot(path) &&
  !matchesArrivalSnapshot(path) &&
  !matchesMobileSummary(path) &&
  !matchesHotelParitySnapshot(path) &&
  !matchesNativeWidgetSnapshot(path) &&
  !matchesHotelCountrySnapshot(path) &&
  !(sentinelScope&&sentinelApproved.has(path)&&git("show",sentinelSnapshot+":"+path)===readFileSync(path,"utf8")) &&
  !(worldwideScope&&approvedWorldwide.has(path)) &&
  !(hotelHandoffScope&&allowedHotelFixes.has(path)) &&
  !(hotelDirectScope&&new Set([
    "src/components/hotel/HotelBookingExperience.tsx",
    "src/components/hotel/HotelDiscoveryShowcase.tsx",
    "src/lib/travel/klook-hotel-search.ts"
  ]).has(path)));
 if(sensitive.length)throw Error("Connected Travel PR must not modify supplier SDKs, API routes, shared theme or fare logic: "+sensitive.join(", "));
 if(hotelDirectScope){
  const approved=new Set([
    "src/components/travel/ConnectedTravelWorkspace.tsx",
    "src/components/hotel/HotelBookingExperience.tsx",
    "src/components/hotel/HotelDiscoveryShowcase.tsx",
    "src/app/hotels/explore/[slug]/page.tsx",
    "src/lib/travel/klook-hotel-search.ts",
    "tests/hotel-booking-fallback-cities.test.mjs",
    "tests/hotel-storefront-hopegoo-style.test.mjs",
    "tests/nuitee-hotel-discovery-seo.test.mjs",
    "tests/pr204-handoff-integrity.test.mjs",
    "tests/travel-hotels-direct-handoff.test.mjs",
    "scripts/qa-connected-travel.mjs",
    "scripts/check-connected-travel-boundaries.mjs",
    "scripts/check-hotel-landing-boundaries.mjs"
  ]);
  const unexpected=[...changed].filter(path=>!approved.has(path));
  if(unexpected.length)throw Error("PR240 contains unreviewed extra files: "+unexpected.join(","));
  for(const protectedPath of [
    "src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
    "src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts",
    "src/app/globals.css","src/app/flights/page.tsx",
    "src/components/flights/FlightHero.tsx",
    "src/components/mobile/MobileSupplierShowcase.tsx"
  ])if(changed.has(protectedPath))throw Error("PR240 must preserve working provider and theme: "+protectedPath);
  const hotelUI=readFileSync("src/components/travel/ConnectedTravelWorkspace.tsx","utf8");
  const bookingUI=readFileSync("src/components/hotel/HotelBookingExperience.tsx","utf8");
  const linkRouter=readFileSync("src/lib/travel/klook-hotel-search.ts","utf8");
  if(!hotelUI.includes('<HotelBookingExperience currency={draft.currency} directHandoff />')||
     !bookingUI.includes('if (directHandoff || !window.matchMedia(embeddedResultsMedia).matches)')||
     !linkRouter.includes('VERIFIED_HOTEL_DESTINATIONS')||
     /https:\/\/www\.klook\.com\/en-IN\/search\/result/.test(linkRouter))
    throw Error("PR240 must reuse vetted Nuitee SDK, exact Klook Hotels categories and reject unreviewed city results URLs");
 }
 const read=path=>readFileSync(path,"utf8");
 const original=path=>git("show",base+":"+path);
 if(changed.has("src/app/travel/page.tsx")){
  const expected=original("src/app/travel/page.tsx")
   .replace('import TravelSectionNav from "@/components/travel/TravelSectionNav";','import TravelSectionNav from "@/components/travel/TravelSectionNav";\nimport ShareTripPlanButton from "@/components/engagement/ShareTripPlanButton";')
   .replace('      <TravelSectionNav />','      <TravelSectionNav />\n      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6"><div className="gth-glass rounded-2xl border border-[var(--border)] p-4 sm:p-6"><h2 className="text-lg font-semibold">Plan a trip with friends</h2><p className="mt-2 text-xs text-[var(--text-soft)]">Choose a city and share a ready-to-send trip invitation with hotel and flight research links. No live deal or price is claimed.</p><ShareTripPlanButton title="Weekend / festival group trip" path="/travel"/></div></div>');
  if(read("src/app/travel/page.tsx")!==expected)throw Error("Travel page may add only the reviewed self-contained trip share entry");
 }
 if(changed.has("src/app/flights/page.tsx")){
  const expected=original("src/app/flights/page.tsx")
   .replace('import ShareFeedbackActions from "@/components/engagement/ShareFeedbackActions";','import ShareFeedbackActions from "@/components/engagement/ShareFeedbackActions";\nimport ShareTripPlanButton from "@/components/engagement/ShareTripPlanButton";')
   .replace('      <TravelSectionNav />','      <TravelSectionNav />\n      {city&&<div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6"><ShareTripPlanButton title={"Flight trip to "+city} city={city} airportCode={destination} path="/flights"/></div>}');
  const approvedFlightPage=worldwideScope?original("src/app/flights/page.tsx").replace('import AviasalesWhiteLabel',"import {tripDirectHref} from \"@/lib/travel/trip-direct-affiliate\";\nimport AviasalesWhiteLabel").replace('<AviasalesWhiteLabel isResultsView={isResultsView} />',"<AviasalesWhiteLabel isResultsView={isResultsView} /><div className=\"mx-auto max-w-7xl px-4 py-3 sm:px-6\"><a href={tripDirectHref(\"flights\")??\"/flights\"} rel=\"sponsored noopener noreferrer\" className=\"gth-btn inline-flex min-h-11 items-center rounded-xl px-4\">Search another flight network</a><p className=\"mt-2 text-xs text-[var(--text-soft)]\">Enter your itinerary on the booking site to check current options.</p></div>"):expected;
  if(read("src/app/flights/page.tsx")!==approvedFlightPage&&!matchesArrivalSnapshot("src/app/flights/page.tsx"))throw Error("Flight page may add only the reviewed non-provider trip share entry");
 }
 if(hotelHandoffScope){
  // This branch repairs explicitly reviewed hotel handoffs only. Protect the
  // supplier SDK, production booking parser, original 12Go flights and theme.
  for(const protectedPath of [
   "src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
   "src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts",
   "src/components/mobile/MobileSupplierShowcase.tsx","src/app/flights/page.tsx",
   "src/app/globals.css"
  ])if(changed.has(protectedPath))throw Error("Hotel fix cannot modify protected working provider: "+protectedPath);
  const travel=read("src/components/travel/ConnectedTravelWorkspace.tsx");
  const hotel=read("src/lib/travel/connected-hotel-handoff.ts");
  if(!travel.includes("window.location.assign(directHotelHref)")||
     !hotel.includes("resolveHotelRoute")||
     !hotel.includes("hotelWhiteLabelSearchUrl")||
     !hotel.includes("trackedHotelCityHref")||
     /\bfetch\s*\(|process\.env|SERVICE_ROLE_KEY|api\.liteapi\.travel/.test(hotel))
    throw Error("Hotel Find stays requires fixed-origin no-API direct provider handoff");
 }
 if(flightHandoffScope){
  const src=read("src/lib/travel/connected-trip.ts");
  if(/\bfetch\s*\(|api\.12go|process\.env|NUITEE_.*KEY/.test(src))
    throw Error("Flight handoff cannot add API calls, credentials or paid supplier access");
  if(!src.includes("connectedTwelveGoFlightHref")||!src.includes('mode:"flight"')||
     !src.includes("connectedFlightHref"))throw Error("12Go preferred + Aviasales fallback must coexist");
  if([...changed].some(path=>/\.css$/.test(path)))
    throw Error("Flight handoff branch may not edit any CSS");
 }
 console.log("PASS: exact main-based reviewed Travel/Flights additions, supplier and fare source paths protected; fixed legacy guard retained.");
 process.exit(0);
}

const allowed=new Set([
 "src/app/travel/page.tsx","src/app/flights/page.tsx","src/components/travel/ConnectedTravelWorkspace.tsx",
 "src/components/travel/ConnectedTravelWorkspace.module.css","src/components/travel/NuiteeFlightHandoff.tsx",
 "src/components/hotel/NearbyHotelDiscovery.tsx","src/lib/travel/connected-trip.ts","src/lib/flights/fare-search.ts",
 "vercel.json","tests/connected-travel.test.mjs","scripts/check-connected-travel-boundaries.mjs",
 "scripts/qa-connected-travel.mjs",".github/workflows/gth-connected-travel.yml","docs/releases/connected-travel-20261109.md"
 ,"src/components/travel/TravelAirportField.tsx","src/lib/travel/travel-editorial.ts","src/app/travel/TravelLanding.module.css",
 "src/lib/travel/connected-experiences.ts","src/components/travel/ConnectedExperienceGallery.tsx","src/components/travel/ConnectedExperienceProductCard.tsx",
 "src/components/travel/ConnectedTravelEntry.tsx","src/app/api/travel/experiences/route.ts",
 "tests/travel-premium-discovery.test.mjs","tests/travel-action-labels.test.mjs","scripts/travel-action-copy.json","scripts/qa-travel-experiences-fixture.mjs"
 ,"scripts/travel-action-preserved-sha256.json"
 ,"tests/hotel-marketplace.test.mjs","tests/osm-place-seo.test.mjs"
 ,"tests/hotel-booking-journey.test.mjs","tests/hotel-travelpayouts-drive-fallback.test.mjs","tests/revenue-growth-staging-20261104.test.mjs"
]);
const copy=JSON.parse(readFileSync("scripts/travel-action-copy.json","utf8"));
for(const [path,pairs] of Object.entries(copy)){
 allowed.add(path);
 let expected=git("show","e0d1925fd2084584e984b7f04fb3823f4b757394:"+path);
 for(const [before,after]of pairs){if(!expected.includes(before))throw Error("Copy guard target missing: "+path);expected=expected.replaceAll(before,after);}
 if(readFileSync(path,"utf8")!==expected)throw Error("Only owner-requested action labels may change outside the Travel hub: "+path);
}
const paths=[git("diff","--name-only",baseline,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(value=>value.trim().split("\n").filter(Boolean));
const extra=[...new Set(paths)].filter(path=>!allowed.has(path));if(extra.length)throw Error("Changes outside connected Travel scope: "+extra.join(", "));
const read=path=>readFileSync(path,"utf8"),original=path=>git("show",baseline+":"+path);
if(read("src/lib/flights/fare-search.ts")!==original("src/lib/flights/fare-search.ts").replace("function flightPartnerUrl(","export function flightPartnerUrl("))throw Error("Existing fare behavior must stay unchanged");
const flightPage=read("src/app/flights/page.tsx").replace('import NuiteeFlightHandoff from "@/components/travel/NuiteeFlightHandoff";\n',"").replace('          <NuiteeFlightHandoff />\n',"");
if(flightPage!==original("src/app/flights/page.tsx"))throw Error("Only the verified optional Nuitee handoff may extend Flights");
const oldVercel=JSON.parse(original("vercel.json")),newVercel=JSON.parse(read("vercel.json"));
if(newVercel.git.deploymentEnabled["feat/travel-connected-journey-20261109"]!==false)throw Error("Work branch preview must be disabled");
delete newVercel.git.deploymentEnabled["feat/travel-connected-journey-20261109"];
if(JSON.stringify(oldVercel)!==JSON.stringify(newVercel))throw Error("Other release settings must stay unchanged");
console.log("PASS: connected Travel UI and owner-requested neutral action copy only. Supplier behavior, fixed URLs, paid API boundaries, ecosystem layouts, app, shared CSS, database/security and SEO are preserved.");
