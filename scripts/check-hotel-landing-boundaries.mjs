import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
const baseline="5d198ab775e5dd44f92f4d8f721a87728e7e06bd";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8"});
const allowed=new Set([
 "src/app/tender/layout.tsx","src/app/tender/TenderForms.module.css",
 "src/app/hotels/page.tsx","src/app/hotels/layout.tsx","src/app/hotels/HotelsLanding.module.css",
 "src/components/hotel/NuiteeHotelOffers.tsx","tests/nuitee-hotel-discovery-seo.test.mjs",
 "src/components/hotel/NuiteeHotelsListWidget.tsx","src/components/hotel/NuiteeHotelsListWidget.module.css","src/components/hotel/nuitee-widget-theme.ts",
 "tests/nuitee-free-usage-boundary.test.mjs","docs/nuitee-integration-cost-boundary-20261109.md",
 "src/lib/travel/hotel-currency.ts","src/lib/travel/nuitee-free-currencies.ts","src/lib/travel/hotel-whitelabel.ts",
 "src/app/api/hotels/reference/currencies/route.ts","src/components/hotel/HotelCurrencySelector.tsx",
 "src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/HotelsDiscoveryPlacement.tsx",
 "tests/nuitee-free-currencies.test.mjs","tests/hotels-mobile-whitelabel-width.test.mjs","scripts/qa-nuitee-free-reference.mjs",
 "scripts/qa-hotel-landing.mjs","scripts/check-hotel-landing-boundaries.mjs",
 ".github/workflows/gth-hotel-landing-qa.yml","docs/releases/hotels-premium-20261109.md"
 ,"src/app/globals.css"
 ,"src/lib/travel/nuitee-read-budget.ts","src/lib/travel/hotel-audience.ts","src/lib/travel/nuitee-free-hotels.ts",
 "src/app/api/hotels/discovery/route.ts","src/components/hotel/NearbyHotelDiscovery.tsx","src/lib/security/rate-limit.ts",
 "src/lib/travel/hotel-provider-search.ts","src/app/hotels/explore/[slug]/page.tsx",
 "tests/hotel-whitelabel.test.mjs","tests/hotel-travelpayouts-drive-fallback.test.mjs","tests/travel-conversion-gates.test.mjs",
 "tests/hotel-nearby-search.test.mjs","tests/hotel-booking-journey.test.mjs","tests/hotel-geographic-discovery.test.mjs"
 ,"tests/revenue-growth-staging-20261104.test.mjs","tests/12go-official-search.test.mjs"
]);
// The original 2026-11-09 hotel-release guard compares that release to its
// own baseline. Modern PRs have many legitimate merged changes after that date.
// For pull requests, evaluate only the proposed branch diff against its actual
// target branch, while retaining every existing protected CSS/rate/security assertion.
const baseBranch=process.env.GITHUB_BASE_REF;
if(baseBranch&&!/^[A-Za-z0-9._/-]+$/.test(baseBranch))throw Error("Invalid PR base ref");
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
const diffBase=migrationScope?migrationSnapshot:baseBranch?"origin/"+baseBranch:baseline;
const paths=[git("diff","--name-only",diffBase,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));

// PR320: owner-requested customer-facing partner/flight UI redesign.
// Allow only immutable, enumerated candidate blobs in this exact PR.
// This is not a general supplier, CSS, test or deployment exception.
const flight320Scope=process.env.GITHUB_EVENT_NAME==="pull_request"&&
 process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&
 process.env.GITHUB_REF==="refs/pull/320/merge"&&
 process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/customer-facing-partners-20261206";
const flight320Snapshot="b614a07043ada8374e07e7229f6c08b068c00c53";
const flight320Base="74fb935c1b2b20b3f3aede55bc5d2b91cab0f03f";
const flight320Files=new Set(["scripts/link-sentinel-audit.mjs","scripts/qa-connected-travel.mjs","scripts/qa-trip-affiliate-widgets.mjs","src/app/app/flights/page.tsx","src/app/flights/layout.tsx","src/app/flights/page.tsx","src/components/flights/AviasalesWhiteLabel.tsx","src/components/flights/FlightPartnerComparison.tsx","src/components/flights/FlightSearchFormGate.tsx","src/components/flights/FlightSupplierTabs.tsx","src/components/partners/PartnerSpotlight.tsx","src/components/partners/PromotionControls.tsx","src/components/partners/spotlight.module.css","src/lib/flights/partner-comparison.ts","src/lib/partners/spotlight.ts","tests/12go-official-search.test.mjs","tests/flight-marketplace.test.mjs","tests/flight-partner-comparison.test.mjs","tests/flight-search-results-routing.test.mjs","tests/flight-visual-recovery.test.mjs","tests/flight-whitelabel-release.test.mjs","tests/public-partner-spotlight.test.mjs"]);
const flight320Guards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesFlight320Snapshot(path){
 if(!flight320Scope||!flight320Files.has(path))return false;
 return git("rev-parse",flight320Snapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(flight320Scope){
 if(git("rev-parse","origin/main").trim()!==flight320Base||
    git("rev-parse","HEAD^1").trim()!==flight320Base)throw Error("PR320 target advanced; require review of rebased candidate");
 git("merge-base","--is-ancestor",flight320Snapshot,"HEAD^2");
 const actual=git("diff","--name-only",flight320Base,"HEAD").trim().split("\n").filter(Boolean);
 if(actual.length!==flight320Files.size+flight320Guards.size||
    actual.some(path=>!flight320Files.has(path)&&!flight320Guards.has(path)))throw Error("PR320 diff differs from exact authorized scope");
 for(const path of flight320Files)if(!matchesFlight320Snapshot(path))throw Error("PR320 candidate blob drift: "+path);
 const drift=[git("diff","--name-only",flight320Snapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(drift.some(path=>!flight320Guards.has(path)))throw Error("PR320 unexpected runtime or worktree changes");
 git("diff","--exit-code",flight320Base,"HEAD","--","src/app/globals.css","src/app/layout.tsx","src/middleware.ts","src/lib/router/deepLinkFactory.ts","src/lib/security","src/lib/travel","src/app/api","src/components/hotel","supabase","wrangler.toml","wrangler.jsonc");
}

// Explicitly reviewed PR #207 + consolidation public UX/handoff paths.
// No admin, server API, database, RLS, middleware, environment, secrets or theme files.
const reviewedPublicHandoffs=new Set([
 "src/app/mega-aggregator/EcosystemUnifiedSearch.tsx",
 "src/app/mega-aggregator/EcosystemHub.tsx",
 "src/components/sections/EcosystemPillars.tsx",
 "src/components/mobile/MobileAppDashboard.tsx",
 "src/components/mobile/MobileDiscoveryRail.tsx",
 "src/components/mobile/MobileSupplierShowcase.tsx",
 "tests/super-app-home-supplier-ux.test.mjs",
 "tests/mega-aggregator-upgrade.test.mjs",
 "tests/ecosystem-all-services-hub.test.mjs",
 "tests/mega-aggregator-hero-carousel.test.mjs",
 "tests/super-app-research-desk-entry.test.mjs",
 "scripts/qa-app-unified-journey.mjs",
 "src/app/app/page.tsx",
 "src/app/app/ecosystem/page.tsx",
 "src/app/app/hotels/page.tsx",
 "src/app/attractions/cities/page.tsx",
 "src/app/hotels/results/page.tsx",
 "src/app/hotels/results/HotelResults.tsx",
 "src/components/MobileNav.tsx",
 "src/app/mega-aggregator/EcosystemHeroCarousel.tsx",
 "src/app/manifest.ts",
 "src/components/HotelSearch.tsx",
 "src/components/sections/HeroSearch.tsx",
 "src/components/sections/HotelScroll.tsx",
 "tests/home-card-layout-regression.test.mjs",
 "tests/hotel-booking-intent-regression.test.mjs",
 "tests/mega-ecosystem-home.test.mjs",
 "tests/mobile-app-premium-rails.test.mjs",
 "tests/mobile-app-section-tabs.test.mjs",
 "tests/mobile-home-ecosystem-route.test.mjs",
 "tests/mobile-ecosystem-home-unification.test.mjs",
 "tests/consolidated-pr204-206-207-release.test.mjs",
 "src/app/destinations/[slug]/page.tsx",
 "src/app/hotels/[slug]/page.tsx",
 "src/app/search/page.tsx",
 "src/app/tickets/WorldwideTicketExplorer.tsx",
 "src/components/home/FlagshipHome.tsx",
 "src/components/home/HomeCapabilityProof.tsx",
 "src/lib/destinations/ecosystem.ts",
 "src/lib/mobile/universal-search.ts",
 "src/lib/travel/stadium-ticket-routing.ts",
 "tests/destination-travel-intent.test.mjs",
 "tests/destination-worldwide-ecosystem.test.mjs",
 "tests/four-pillars-editorial-pexels.test.mjs",
 "tests/home-public-capabilities.test.mjs",
 "tests/hotel-destination-master.test.mjs",
 "tests/hotel-marketplace.test.mjs",
 "tests/mobile-universal-search-routing.test.mjs",
 "tests/pr204-handoff-integrity.test.mjs",
 "tests/worldwide-ticket-sources.test.mjs"
]);
// Precisely scoped, independently tested PR #211 growth additions. This
// branch adds browser-only share/QR/PDF/watch tools without changing supplier
// SDKs, global CSS, private APIs, database policies or existing booking hosts.
const reviewedGrowthFiles=new Set([
 ".github/workflows/context-links-sharing-qa.yml",
 ".github/workflows/gth-app-unified-journey-qa.yml",
 ".github/workflows/gth-tender-portal-upgrade.yml",
 "scripts/qa-growth-bundle.mjs",
 "src/app/app/services/[id]/page.tsx",
 "src/app/flights/page.tsx",
 "src/app/real-estate/broker-catalog/page.tsx",
 "src/app/real-estate/mini-catalog/page.tsx",
 "src/app/real-estate/registry/compare/page.tsx",
 "src/app/real-estate/saved/page.tsx",
 "src/app/real-estate/tools/page.tsx",
 "src/app/stadiums/StadiumEventDiscovery.tsx",
 "src/app/stadiums/StadiumUpcomingEvents.tsx",
 "src/app/travel/airports/[iata]/page.tsx",
 "src/components/engagement/ComparisonPdfButton.tsx",
 "src/components/engagement/LocalWatchButton.tsx",
 "src/components/engagement/ShareFeedbackActions.tsx",
 "src/components/mobile/AppInstall.tsx",
 "src/components/real-estate/BrokerCatalogGenerator.tsx",
 "src/components/real-estate/BrokerProjectPicker.tsx",
 "src/components/real-estate/BrokerVoiceInput.tsx",
 "src/components/real-estate/ExplorerCard.tsx",
 "src/components/real-estate/RegistryDiscovery.tsx",
 "src/components/real-estate/SavePropertyButton.tsx",
 "src/lib/real-estate/saved.ts",
 "src/components/real-estate/PropertyCardPro.tsx",
 "src/components/real-estate/PropertyDetailClient.tsx",
 "src/components/tender/TenderMarketplacePanels.tsx",
 "src/components/tender/TenderSavedWorkspace.tsx",
 "src/lib/client/comparison-pdf.ts",
 "public/sw.js",
 "src/lib/client/vendor/qrcodegen.ts",
 "src/lib/mobile/app-dashboard.ts",
 "src/lib/real-estate/broker-catalog.ts",
 "tests/automated-context-links-sharing.test.mjs",
 "tests/growth-conversion-bundle.test.mjs",
 "src/lib/client/broker-poster.ts",
 "src/lib/tender/readiness-score.ts",
 "src/components/tender/BidReadinessReport.tsx",
 "src/components/engagement/ShareComparisonButton.tsx",
 "src/components/engagement/ShareTripPlanButton.tsx",
 "src/app/tender/page.tsx",
 "src/app/travel/page.tsx",
 "src/app/stadiums/[slug]/page.tsx",
 "tests/viral-growth-tools.test.mjs",
 "scripts/qa-viral-growth-tools.mjs",
 "scripts/check-connected-travel-boundaries.mjs",
 "scripts/qa-connected-travel.mjs",
 "tests/mobile-app-handoff-safety.test.mjs",
 ".github/workflows/gth-consolidation-gates.yml"
]);
// PR #221 source-reviewed white-label branding change set. Never allow arbitrary
// unrelated files merely because they are under src/. A filename is permitted
// only when its exact Git blob SHA is the one reviewed in this brand-only batch.
// If any implementation, URL, API, policy or CSS changes later, the blob check
// fails closed until that precise edit receives another review.
const reviewedBrandBlobs=new Map([
  ["tests/pr204-handoff-integrity.test.mjs","1f5db509d6c20d80ed68c3424b135fbd97fb9e62"],
  ["tests/live-public-ux-audit-fixes.test.mjs","4816c40615cc4f46f0cfbf7920c76016e12a85f8"],
  ["tests/cruises-indian-waters.test.mjs","4184e9c907e39fc440732d21b199ba10b365813c"],
  ["tests/consolidated-pr204-206-207-release.test.mjs","a3397a59e8e8997add7f77cfb03df6479e240f06"],
  ["tests/attraction-ticket-partner-discovery.test.mjs","c12aff705d198094994a17ad1f58d5b52a7763c0"],
  ["README.md","57d45a5d08cee9cd14c958e8347c44eb9c825400"],
  ["src/app/(mapped-places)/attractions/osm/[id]/page.tsx","1277f14ec0c50888950800e31ef3d8dbb3b7f4e6"],
  ["src/app/attractions/page.tsx","b3d43426a00bc370620dc2040e79e1f1afadd9e2"],
  ["src/app/cars/page.tsx","d624a86909d86aa1de7dda2be648add62deee352"],
  ["src/app/cruises/page.tsx","8f1736c36a02aa01147561c51e68a440e66ff49e"],
  ["src/app/flights/layout.tsx","fd53b03891d6d72e3ebd7aba27a266c19fc518a4"],
  ["src/app/gth-ecosystem-manifest/page.tsx","a008e886210b53a3a0565b778d8f1ff9eadf42e2"],
  ["src/app/hotels/stay/[id]/page.tsx","bbf29ff424960dcf77093ff2135814e2ac5ee229"],
  ["src/app/layout.tsx","f3aa85a7d36f920f21efa9f4dedd61769d169c16"],
  ["src/app/mega-aggregator/page.tsx","e3abfe67c9bf8ad85b17315cd5789d3080643217"],
  ["src/app/sitemap.ts","3de57f54e711d013d82580a65ea4dbb0503495db"],
  ["src/app/system/page.tsx","a98dd1968ee785b1893ebe2b6c0df95df5cf8b31"],
  ["src/app/transfers/page.tsx","bdd8d3d2f73293d2d83c7caa8f1f0624e7efe423"],
  ["src/app/travel/airports/page.tsx","9c1ea4c2db9b3e682bdda9b89770ff86691e45e8"],
  ["src/components/ecosystem/SmartSynergy.tsx","46df65bdc87ef1712364d6ffdb56c28685a9c665"],
  ["src/components/flights/AviasalesWhiteLabel.tsx","04bb8db6c21d7c108eb68b2e4633f69fea7d9bb7"],
  ["src/components/gth/TrustMatrix.tsx","13da6d7a06716691802e8bfb235e410eeff058a2"],
  ["src/components/hotel/HotelBookingLinkReview.tsx","7d665dc3a1f1bc2064904e2bed306045aee8f990"],
  ["src/components/sections/TrustMatrix.tsx","e785b095d9cc33e70a5f3611ff778ab7bd34d72f"],
  ["src/components/seo/EcosystemGuideResources.tsx","f7e7f64eb05518cea5a4c6afef99d7374b97147f"],
  ["src/components/seo/SiteIdentitySchema.tsx","8e704fd844f667cb0bfc36699d8abe38027b0bc3"],
  ["src/components/tours/ReviewedPartnerCard.tsx","254b438af33284fc5b6f0771b9a87271186ded19"],
  ["src/components/tours/ReviewedPartnerCatalog.tsx","45217db756eb3ced5de7171c088601dba26bef01"],
  ["src/components/tours/SupplierTourCard.tsx","e474a906e3cb16b19a5fdd2309de7394519a5e80"],
  ["src/components/tours/SupplierTourCatalog.tsx","fb055100fe64bedaf2ada2d5e4bda6edbe9efb71"],
  ["src/components/tours/TiqetsPartnerWidgets.tsx","90e5998b3d11c9f1f05c6b880348810d7c7423bc"],
  ["src/components/tours/TourAffiliateMarketplace.tsx","b3c16c94c068d3ed46bf9ed6bec02f20ca8ec13a"],
  ["src/components/tours/TourSearchHero.tsx","f753de1dda64c32bd6646dada877ebcb80e7a911"],
  ["src/components/travel/AirportDiscoveryTools.tsx","d439017b758c40cae2d057bfb2a492e806665744"],
  ["src/components/travel/AirportJourneyServices.tsx","e080222b60b8608dcdcdedd06c19a5a1e6080aee"],
  ["src/components/travel/DealsDiscovery.tsx","6ec5462af931593ffd978a6bbf5526bacf4765f1"],
  ["src/components/travel/GuidePartnerHandoffs.tsx","1b028f16113dc4ee8fb837a76f75df42d87bc7ea"],
  ["src/components/travel/IndianWaters.tsx","6a88b14df7ab7b9a414180c776b34208c6b65591"],
  ["src/components/travel/TransferProviderWidgets.tsx","d6f9945aa40aa37f56fbd313ebc4439fb4b8480d"],
  ["src/components/travel/TravelPartnerSearch.tsx","6dc4eb37ee2c4b04fc30a7d8a8b975aa53859b53"],
  ["src/components/travel/TravelpayoutsCarWidget.tsx","0fabacc142d0eb5a8935c7c4893bfcf06f2fafb7"],
  ["tests/enterprise-identity-manifest.test.mjs","417093552f2b86438747b5673e53e314c900cd98"],
  ["tests/pr221-brand-identity.test.mjs","849e9fd820863886bcb129c0c67e03633561c699"],
  ["tests/transfer-widgets.test.mjs","811996b218c764d0c60e9f84c75fc60c3f192833"],
]);
function isExactReviewedBrandBlob(path){
 const expected=reviewedBrandBlobs.get(path);
 return Boolean(expected&&git("hash-object","--",path).trim()===expected);
}
// Exact PR #227 mobile storefront scope. Do not broaden this allowlist to
// arbitrary src/, CSS, server routes or supplier SDK files.
for (const path of [
 "src/components/hotel/HotelDiscoveryShowcase.tsx",
 "tests/hotel-storefront-hopegoo-style.test.mjs",
 "tests/hotel-date-free-discovery.test.mjs",
 "tests/osm-attractions-contract.test.mjs",
 "vercel.json",
]) allowed.add(path);

// A narrowly reviewed recovery PR may touch booking UI, bounded directory
// error handling and QA, but never the working supplier SDK, 12Go or theme.
const hotelRecoveryBranch=process.env.GITHUB_HEAD_REF==="fix/hotel-goa-dubai-booking-and-directory-20261119";
const directHotelBranch=process.env.GITHUB_HEAD_REF==="fix/travel-hotels-nuitee-direct-20261119";
if(directHotelBranch){
 for(const path of [
  "src/components/travel/ConnectedTravelWorkspace.tsx",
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
 ])allowed.add(path);
 for(const path of [
  "src/app/globals.css","src/lib/travel/hotel-whitelabel.ts",
  "src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts",
  "src/lib/travel/connected-trip.ts","src/components/mobile/MobileSupplierShowcase.tsx",
  "src/app/flights/page.tsx"
 ])if(paths.includes(path))throw Error("PR240 must not modify working supplier/security/theme: "+path);
}

if(hotelRecoveryBranch){
 for(const path of [
  "src/app/api/hotels/route.ts","src/components/travel/ConnectedTravelWorkspace.tsx",
  "src/lib/travel/connected-hotel-handoff.ts","src/lib/travel/klook-hotel-search.ts",
  "tests/hotel-booking-fallback-cities.test.mjs","tests/hotel-integrated-handoff.test.mjs",
  "tests/hotel-filter-pagination.test.mjs",
  "tests/travel-hotels-direct-handoff.test.mjs","scripts/qa-connected-travel.mjs",
  "scripts/check-connected-travel-boundaries.mjs"
 ])allowed.add(path);
 for(const protectedPath of [
  "src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
  "src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts",
  "src/components/mobile/MobileSupplierShowcase.tsx","src/app/globals.css"
 ])if(paths.includes(protectedPath))throw Error("Hotel recovery cannot alter working supplier/theme: "+protectedPath);
}
// A Vercel configuration edit is permitted ONLY to disable previews for this
// unverified draft branch. The rest of the project configuration must be byte-
// equivalent at the parsed JSON level to its merge base.
if (paths.includes("vercel.json")) {
 const current=JSON.parse(readFileSync("vercel.json","utf8"));
 const original=JSON.parse(git("show",diffBase+":vercel.json"));
 const previewBranch=hotelRecoveryBranch?"fix/hotel-goa-dubai-booking-and-directory-20261119":"feat/hotel-date-free-discovery-20261118";
 if(current.git?.deploymentEnabled?.[previewBranch]!==false)
   throw Error("Hotel storefront draft branch must not auto-deploy on Vercel");
 delete current.git.deploymentEnabled[previewBranch];
 if(JSON.stringify(current)!==JSON.stringify(original))
   throw Error("Unexpected Vercel changes beyond disabled storefront preview");
}
if (paths.includes("tests/osm-attractions-contract.test.mjs")) {
 const sync=readFileSync(".github/workflows/gth-osm-attractions-sync.yml","utf8");
 if(!/if: \$\{\{ false \}\}/.test(sync) || /^  schedule:|^  push:/m.test(sync))
   throw Error("Do not re-enable the paused attraction importer to satisfy legacy tests");
}

const storefrontPath="src/components/hotel/HotelDiscoveryShowcase.tsx";
if(paths.includes(storefrontPath)){
 const storefront=readFileSync(storefrontPath,"utf8");
 if(/SUPABASE_SERVICE_ROLE_KEY|NEXT_PUBLIC_.*SECRET|ODDS_API_KEY|api\.the-odds-api|hopegoo\.com|booking\.com\/hotel/i.test(storefront))
   throw Error("Storefront may not expose keys, paid supplier calls or untracked direct booking URLs");
}

// The original hotel-only allowlist should not reject the separately tested
// multi-sector PR. Its additional files must match an exact pinned snapshot;
// future unreviewed changes fail closed, and the CSS/rate guards below still run.
const integrationSnapshot="b372ca076189e1d84d46cc04acb0996947cdde82";
function matchesPinnedIntegrationSnapshot(path){
 if(process.env.GITHUB_BASE_REF!=="main"||process.env.GITHUB_HEAD_REF!=="feat/gth-decision-platform-integrated-20261117")return false;
 try{
  const expected=git("rev-parse",integrationSnapshot+":"+path).trim();
  return /^[0-9a-f]{40}$/.test(expected)&&git("hash-object","--",path).trim()===expected;
 }catch{return false;}
}
// PR #248 combines reviewed SEO/brand metadata with a gated hotel detail
// schema. Its hotel file legitimately triggers this workflow, so do not skip
// hotel booking/layout tests. ONLY the exact reviewed blob versions from the
// immutable prior PR head may pass. Any new or modified SEO file fails closed.
// The historical CSS, rate-limit, provider and supplier-test checks below
// remain unchanged and still execute for every PR.
const pinnedSeoHead="51f998404b95f58854b4f273ddf3601243294258";
const pinnedSeoPaths=new Set([
 "src/app/hotels/stay/[id]/page.tsx",
 "src/app/page.tsx",
 "src/app/sitemap-index.xml/route.ts",
 "src/app/tender/[id]/page.tsx",
 "src/app/tours/[slug]/page.tsx",
 "src/components/home/FlagshipHome.module.css",
 "src/components/home/FlagshipHome.tsx",
 "src/components/seo/SiteIdentitySchema.tsx",
 "src/lib/seo/large-sitemaps.ts",
 "src/lib/seo/vertical-structured-data.ts",
 "tests/flagship-home.test.mjs",
 "tests/home-public-capabilities.test.mjs",
 "tests/large-scale-seo-sitemaps.test.mjs",
 "tests/official-site-identity-search.test.mjs",
 "tests/seo-master-index-resilience.test.mjs",
 "tests/seo-vertical-structured-data.test.mjs"
]);
// PR #249's independently verified attraction-discovery change set was
// consolidated into PR #248. Its exact reviewed Git blobs are accepted only
// on the PR #248 branch. Other versions, paths or branches fail closed.
const pinnedSeoDiscoveryBlobs=new Map([
 ["src/app/destinations/[slug]/page.tsx","2637e24f2e1d2928afb973c25ee27475f5562d59"],
 ["src/lib/destinations/ecosystem.ts","745f5f479516d47f3117dcb95e34fbcac32343c3"],
 ["tests/destination-travel-intent.test.mjs","273b7cd5c769a7c1edd6de24114dd75834b41c04"],
 ["tests/destination-ssr-metadata-cache.test.mjs","7581422f9c855b686a43e20b1017f3570d14dd27"],
 ["backend/ai_engine.py","bd17b003a6a476ed412e04d91d158b6cb9247732"],
 ["backend/engine.py","97c92c9de1273df030dc3332171dcbdfe69be4b0"],
 ["backend/supabase_db.py","5ef0b3ea2768212943787eb32c3d6515d1f6a668"],
 ["tests/test_city_seo_engine.py","5f278a9eef8ba894f75dc287868210e8650bf4c1"],
 [".github/workflows/gth-city-seo-batch.yml","cd13374a07b15070e03fa236873a426a14ac8dbe"],
 ["requirements.txt","28e2763271798d1a6c501e30c68ddfcc7ab21a22"],
 [".github/workflows/gth-city-seo-engine-qa.yml","ad20334e62f9a333916d8f3f078c3964d89ac4b5"]
]);
const seoScope=process.env.GITHUB_BASE_REF==="main"&&
  process.env.GITHUB_HEAD_REF==="fix/flagship-visible-pro-heading-20261122";
// The destination PR also has a fixed, reviewed tree. While it is stacked
// here, permit only byte-identical paths from that reviewed diff.
const reviewedDestinationHead = "01f6dbae341f9d6bce7bff46664f64822c9977f5";
const destinationDiffBase = "51b789f2d125693a0a73919efb5dc25060f4037f";
const reviewedDestinationPaths = seoScope
  ? new Set(git("diff", "--name-only", destinationDiffBase + "..." + reviewedDestinationHead).trim().split("\n"))
  : new Set();
function matchesPinnedSeoBlob(path){
 if(!seoScope)return false;
 try{
  const discoveryBlob=pinnedSeoDiscoveryBlobs.get(path);
  if(discoveryBlob)return git("hash-object","--",path).trim()===discoveryBlob;
  const pinnedHead = pinnedSeoPaths.has(path) ? pinnedSeoHead
    : reviewedDestinationPaths.has(path) ? reviewedDestinationHead : null;
  if (!pinnedHead) return false;
  const expected=git("rev-parse",pinnedHead+":"+path).trim();
  return /^[a-f0-9]{40}$/.test(expected)&&git("hash-object","--",path).trim()===expected;
 }catch{return false;}
}
if(seoScope){
 // Also cover paths allowed by older review sets: require exact snapshot
 // for the whole PR diff, except this scoped guard implementation itself.
 const drift=[...new Set(paths)].filter(path=>
  path!=="scripts/check-hotel-landing-boundaries.mjs"&&!matchesPinnedSeoBlob(path));
 if(drift.length)throw Error("PR #248 contains an unreviewed or changed blob:\n"+drift.join("\n"));
}
// Owner-approved central deep-link integration, scoped to this exact branch and
// immutable source snapshot. No wildcard directories or unconditional skips.
// Even paths on older allowlists must match the pinned integration snapshot.
const deepLinkScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&
 baseBranch==="main"&&process.env.GITHUB_HEAD_REF==="feat/deep-link-sentinel-20261201";
const deepLinkSnapshot="69c03bdbfa134571823d2be4e71164ae7f21cf7c";
const deepLinkGuard="scripts/check-hotel-landing-boundaries.mjs";
const deepLinkPaths=deepLinkScope?new Set(git("diff","--name-only","0cbc3bccee247a1726981add88226e186dcf0865",deepLinkSnapshot).trim().split("\n").filter(Boolean)):new Set();
function matchesDeepLinkSnapshot(path){
 if(!deepLinkScope)return false;
 if(path===deepLinkGuard)return true;
 if(!deepLinkPaths.has(path))return false;
 try{
  const expected=git("rev-parse",deepLinkSnapshot+":"+path).trim();
  return /^[a-f0-9]{40}$/.test(expected)&&git("hash-object","--",path).trim()===expected;
 }catch{return false;}
}
if(deepLinkScope){
 git("merge-base","--is-ancestor",deepLinkSnapshot,"HEAD");
 const drift=[...new Set(paths)].filter(path=>!matchesDeepLinkSnapshot(path));
 if(drift.length)throw Error("Deep-link integration contains unreviewed or changed files:\n"+drift.join("\n"));
 // Protect the landing itself, shared layout/theme, existing SDK and recovery
 // fast paths byte-for-byte against the actual PR target. Existing historical
 // CSS/rate-limit and supplier-test checks below still run.
 const protectedPaths=[
  "src/app/hotels/page.tsx","src/app/hotels/layout.tsx","src/app/hotels/HotelsLanding.module.css",
  "src/app/globals.css","src/app/layout.tsx","src/components/hotel/HotelBookingExperience.tsx",
  "src/components/hotel/NuiteeHotelOffers.tsx","src/components/hotel/NuiteeHotelsListWidget.tsx",
  "src/lib/travel/hotel-whitelabel.ts","src/lib/security/rate-limit.ts",
  "scripts/cloudflare-shell-routing.mjs","scripts/cloudflare-public-html-cache.mjs","scripts/cloudflare-sitemap-cache.mjs",
 ];
 for(const path of protectedPaths)if(git("rev-parse",diffBase+":"+path).trim()!==git("hash-object","--",path).trim())throw Error("Deep-link integration cannot modify protected landing/infra: "+path);
 if(paths.some(path=>path.startsWith("supabase/")||/^wrangler(?:\.|$)/.test(path)))throw Error("Deep-link integration must not modify schema or Worker bindings");
}
// TASK-03A: accept only this branch's immutable candidate tree and keep all
// prior assertions active. No broad directory or workflow exceptions.
const task03Scope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="hardening/task-03a-supabase-edge-shield-20261202";
const task03Snapshot="e1c9783e9235dc70362d84807cd289a83e5bdef8";
const task03Paths=new Set([".github/workflows/supabase-sentinel.yml","docs/review/task-03a-index-rls-review.sql","docs/task-03a-supabase-shield.md","scripts/attractions/import_osm_attractions.py","scripts/import_osm_hotels.py","scripts/import_tenders.py","scripts/ingestion_pacing.py","scripts/supabase-sentinel-audit.mjs","scripts/tenders/official_publication.py","scripts/tours/india_first_sync.py","src/app/api/destination/route.ts","src/app/api/hotels/route.ts","src/app/hotels/page.tsx","src/app/hotels/results/HotelResults.tsx","src/lib/mobile/catalog.ts","src/lib/mobile/destination-catalog.ts","src/lib/mobility/catalog.ts","src/lib/real-estate/public-property-page.ts","src/lib/real-estate/registry-reader.ts","src/lib/supabase.ts","src/lib/supabase/public-client.ts","src/lib/supabase/public-read-shield.ts","src/lib/tender/catalog.ts","src/lib/tender/public-reader.ts","src/lib/travel/hotel-read-pagination.ts","src/lib/travel/osm-place-reader.ts","tests/cloudflare-mobility-recovery.test.mjs","tests/hotel-read-pagination.test.mjs","tests/osm-place-cache.test.mjs","tests/property-crawler-false404.test.mjs","tests/real-estate-buyer-upgrade.test.mjs","tests/real-estate-registry-reliability.test.mjs","tests/registry-preview-upstream-diagnostics.test.mjs","tests/supabase-public-read-shield.test.mjs","tests/tender-read-cache.test.mjs","tests/test_ingestion_pacing.py"]);
const task03Guards=new Set(["scripts/check-hotel-landing-boundaries.mjs","scripts/check-connected-travel-boundaries.mjs"]);
function matchesTask03Snapshot(path){
 if(!task03Scope)return false;
 if(task03Guards.has(path))return true;
 if(!task03Paths.has(path))return false;
 try{return git("rev-parse",task03Snapshot+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
}
if(task03Scope){
 git("merge-base","--is-ancestor",task03Snapshot,"HEAD");
 const delta=[...new Set(paths)];
 const drift=delta.filter(path=>!matchesTask03Snapshot(path));
 if(drift.length)throw Error("TASK-03A contains unpinned changes: "+drift.join(", "));
 const protectedPaths=new Set(["src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx","src/lib/router/deepLinkFactory.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts","src/lib/security/rate-limit.ts"]);
 for(const path of delta)if(protectedPaths.has(path)||path.startsWith("supabase/")||path.startsWith("scripts/cloudflare-")||/^wrangler(?:\.|$)/.test(path)||/(?:^|\/)(?:mediaFactory\.[tj]sx?|RootLayout\.[tj]sx?|public-edge-cache\.[tj]s)$/.test(path))throw Error("TASK-03A protected source changed: "+path);
}

// TASK-03 identity audit: exact reviewed source snapshot, never a broad
// directory exemption. Preserve all pre-existing guards and protected paths.
const task03IdentityScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="audit/task-03-destination-supplier-identity-20261202";
const task03IdentitySnapshot="7a00837072abc79e1bc3c3890f1513ec70fd6c91";
const task03IdentityPaths=new Set([".github/workflows/data-identity-sentinel.yml","docs/ENGINEERING_ROADMAP.md","docs/review/task-03-identity-coverage.json","docs/review/task-03-identity-remediation.md","docs/task-03-destination-supplier-identity-audit.md","scripts/review_destination_identity.py","src/app/api/hotels/route.ts","src/app/app/[section]/[id]/page.tsx","src/app/app/[section]/[id]/prepare/page.tsx","src/app/destinations/[slug]/page.tsx","src/app/hotels/results/HotelResults.tsx","src/app/hotels/stay/[id]/page.tsx","src/components/mobile/MobileDiscoveryRail.tsx","src/lib/destinations/country.ts","src/lib/mobile/catalog.ts","src/lib/mobile/destination-catalog.ts","src/lib/mobile/discovery.ts","src/lib/mobile/research-board.ts","src/lib/tours/destination-partner-catalog.ts","src/lib/tours/persisted-inventory.ts","src/lib/tours/supplier-products.ts","tests/data-identity-sentinel.test.mjs","tests/hotel-detail-images-sidebar.test.mjs","tests/mobile-app-section-tabs.test.mjs","tests/mobile-native-inside-pages.test.mjs","tests/travel-action-labels.test.mjs","tests/destination-ssr-metadata-cache.test.mjs","tests/mobile-app-inner-routes.test.mjs","tests/supabase-public-read-shield.test.mjs","tests/test_destination_identity_review.py"]);
const task03IdentityGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesTask03IdentitySnapshot(path){
 if(!task03IdentityScope)return false;
 if(task03IdentityGuards.has(path))return true;
 if(!task03IdentityPaths.has(path))return false;
 try{return git("rev-parse",task03IdentitySnapshot+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
}
if(task03IdentityScope){
 git("merge-base","--is-ancestor",task03IdentitySnapshot,"HEAD");
 const delta=[...new Set(paths)];
 const drift=delta.filter(path=>!matchesTask03IdentitySnapshot(path)&&!matchesTask03CanonicalSnapshot(path));
 if(drift.length)throw Error("TASK-03 identity audit contains unpinned changes: "+drift.join(", "));
 const protectedPaths=new Set(["src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx","src/lib/router/deepLinkFactory.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts","src/lib/security/rate-limit.ts","src/lib/security/public-edge-cache.ts","src/lib/supabase/public-read-shield.ts","src/lib/supabase/public-client.ts"]);
 for(const path of delta)if(protectedPaths.has(path)||path.startsWith("supabase/")||path.startsWith("scripts/cloudflare-")||path.startsWith(".github/workflows/cloudflare-")||/^wrangler(?:\.|$)/.test(path)||/(?:^|\/)(?:mediaFactory\.[tj]sx?|RootLayout\.[tj]sx?)$/.test(path))throw Error("TASK-03 protected source changed: "+path);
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
 const delta=[...new Set(paths)];
 const drift=delta.filter(path=>!matchesTask03CanonicalSnapshot(path));
 if(drift.length)throw Error("TASK-03 canonical audit contains unpinned changes: "+drift.join(", "));
 const protectedPaths=new Set(["src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx","src/lib/router/deepLinkFactory.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts","src/lib/travel/partner-search.ts","src/lib/travel/connected-trip.ts","src/lib/security/rate-limit.ts","src/lib/security/public-edge-cache.ts","src/lib/supabase/public-read-shield.ts","src/lib/supabase/public-client.ts"]);
 for(const path of delta)if(protectedPaths.has(path)||path.startsWith("supabase/")||path.startsWith("scripts/cloudflare-")||path.startsWith(".github/workflows/cloudflare-")||/^wrangler(?:\.|$)/.test(path)||/(?:^|\/)(?:mediaFactory\.[tj]sx?|RootLayout\.[tj]sx?)$/.test(path))throw Error("TASK-03 protected source changed: "+path);
}

// TASK-05: only the exact cache/resource-budget candidate is allowed.
// All other protected application, supplier, CSS, schema and release paths remain unchanged.
const task05Scope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="hardening/task-05-performance-cache-budgets-20261202";
const task05Snapshot="ab15ab8efbeb8f23cfb571392e097a1564931813";
const task05Paths=new Set(["src/lib/security/public-edge-cache.ts","scripts/cloudflare-public-html-cache.mjs","tests/cloudflare-public-edge-cache.test.mjs","tests/cloudflare-public-html-cache.test.mjs",".github/workflows/cloudflare-build-probe.yml","docs/task-05-performance-cache-budgets.md",".github/workflows/gth-app-unified-journey-qa.yml",".github/workflows/gth-hotel-landing-qa.yml",".github/workflows/gth-connected-travel.yml",".github/workflows/hotel-booking-stadium-relevance-qa.yml",".github/workflows/four-pillars-editorial-media-qa.yml",".github/workflows/context-links-sharing-qa.yml"]);
const task05Guards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesTask05Snapshot(path){
 if(!task05Scope)return false;
 if(task05Guards.has(path))return true;
 if(!task05Paths.has(path))return false;
 try{return git("rev-parse",task05Snapshot+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
}
if(task05Scope){
 git("merge-base","--is-ancestor",task05Snapshot,"HEAD");
 const delta=[...new Set(paths)];
 const drift=delta.filter(path=>!matchesTask05Snapshot(path));
 if(drift.length)throw Error("TASK-05 contains unpinned changes: "+drift.join(", "));
 for(const path of task05Paths)if(!matchesTask05Snapshot(path))throw Error("TASK-05 candidate blob drift: "+path);
 const changedAfterSnapshot=git("diff","--name-only",task05Snapshot,"HEAD").trim().split("\n").filter(Boolean);
 if(changedAfterSnapshot.some(path=>!task05Guards.has(path)))throw Error("TASK-05 candidate snapshot must remain immutable");
}

// TASK-06: exact owner-selected enquiry scope; no supplier or infrastructure exemption.
 const task06Scope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="hardening/task-06-enquiry-conversion-20261202";
 const task06Snapshot="e6cc5d4a9029f6926b557e6c070603df8688fabc";
 const task06Paths=new Set(["src/lib/intelligence/contracts.ts","src/app/api/intelligence/leads/route.ts","src/app/api/admin/intelligence-leads/route.ts","src/components/intelligence/IntelligenceLeadForm.tsx","src/components/admin/EnquiryInbox.tsx","tests/enquiry-source-operations.test.mjs","src/app/api/property/lead/route.ts","src/components/property/LeadModal.tsx","src/app/api/real-estate/enquiries/route.ts","tests/property-production-upgrade.test.mjs","tests/enquiries.test.mjs","docs/task-06-enquiry-conversion.md"]);
 const task06CiSnapshot="a1f32ab2d0c75d3c862841fc852d227980984e05";
 const task06CiPaths=new Set(["tests/real-estate-global-theme.test.mjs",".github/workflows/gth-app-unified-journey-qa.yml",".github/workflows/gth-connected-travel.yml",".github/workflows/gth-hotel-landing-qa.yml"]);
 const task06RecoverySnapshot="cb8fab4d9184f52cb84720e6a08cbec87db78fd1";
 const task06RecoveryPaths=new Set(["src/lib/destinations/country.ts","src/lib/mobile/destination-catalog.ts","tests/data-identity-sentinel.test.mjs","tests/supabase-public-read-shield.test.mjs"]);
 const task06Guards=new Set(["scripts/check-hotel-landing-boundaries.mjs","scripts/check-connected-travel-boundaries.mjs"]);
 function matchesTask06Snapshot(path){
  if(!task06Scope)return false;
  if(task06Guards.has(path))return true;
  if(!task06Paths.has(path)&&!task06CiPaths.has(path)&&!task06RecoveryPaths.has(path))return false;
  const revision=task06RecoveryPaths.has(path)?task06RecoverySnapshot:task06CiPaths.has(path)?task06CiSnapshot:task06Snapshot;
  try{return git("rev-parse",revision+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
 }
 if(task06Scope){
  git("merge-base","--is-ancestor",task06Snapshot,"HEAD");
  git("merge-base","--is-ancestor",task06CiSnapshot,"HEAD");
  git("merge-base","--is-ancestor",task06RecoverySnapshot,"HEAD");
  // Verify every approved candidate blob, even when a future merge changes the diff.
  for(const path of [...task06Paths,...task06CiPaths,...task06RecoveryPaths])if(!matchesTask06Snapshot(path))throw Error("TASK-06 candidate blob drift: "+path);
  for(const path of ["src/lib/security/public-edge-cache.ts","scripts/cloudflare-public-html-cache.mjs","src/app/destinations/[slug]/page.tsx","src/app/travel/airports/[iata]/page.tsx"]){
   if(git("show","origin/main:"+path)!==readFileSync(path,"utf8"))throw Error("TASK-06 cannot change prior hardening: "+path);
  }
  const drift=[...new Set(paths)].filter(path=>!matchesTask06Snapshot(path));
  if(drift.length)throw Error("TASK-06 unpinned changes: "+drift.join(", "));
  for(const path of ["src/app/globals.css","src/app/layout.tsx","src/lib/security/rate-limit.ts","src/lib/router/deepLinkFactory.ts","src/lib/media/mediaFactory.ts"]){
   if(git("rev-parse",task06Snapshot+":"+path).trim()!==git("hash-object","--",path).trim())throw Error("TASK-06 protected source changed: "+path);
  }
 }

// TASK-04 tender runtime correction: exact reviewed blobs, no general exemption.
const tenderRuntimeScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/task-04-tender-detail-runtime-20261203";
const tenderRuntimeSnapshot="dea7ef52f8834bc95665ca93446f30071fa59482";
const tenderRuntimePaths=new Set([".github/workflows/cloudflare-build-probe.yml","src/lib/tender/public-reader.ts","tests/tender-read-cache.test.mjs"]);
const tenderRuntimeGuard="scripts/check-hotel-landing-boundaries.mjs";
function matchesTenderRuntimeSnapshot(path){
 if(!tenderRuntimeScope)return false;
 if(path===tenderRuntimeGuard)return true;
 if(!tenderRuntimePaths.has(path))return false;
 try{return git("rev-parse",tenderRuntimeSnapshot+":"+path).trim()===git("hash-object","--",path).trim();}catch{return false;}
}
if(tenderRuntimeScope){
 git("merge-base","--is-ancestor",tenderRuntimeSnapshot,"HEAD");
 const drift=[...new Set(paths)].filter(path=>!matchesTenderRuntimeSnapshot(path));
 if(drift.length)throw Error("Tender runtime correction contains unpinned paths: "+drift.join(", "));
 for(const path of tenderRuntimePaths)if(!matchesTenderRuntimeSnapshot(path))throw Error("Tender runtime candidate blob drift: "+path);
 const after=git("diff","--name-only",tenderRuntimeSnapshot,"HEAD").trim().split("\n").filter(Boolean);
 if(after.some(path=>path!==tenderRuntimeGuard))throw Error("Tender runtime candidate snapshot must remain immutable");
 const limiter="src/lib/security/rate-limit.ts";
 if(readFileSync(limiter,"utf8")!==git("show","origin/main:"+limiter)||readFileSync(limiter,"utf8")!==git("show",tenderRuntimeSnapshot+":"+limiter))throw Error("Tender runtime correction cannot modify rate policies");
}

// PR #302 comparison: immutable, reviewed read-only option adapter. This is
// not a directory or branch-name allowlist and cannot amend another scope.
const hotelComparisonSnapshot="0b0b00e385b3c32658c916bf6bbc6fe583881067";
const hotelComparisonGuard="scripts/check-hotel-landing-boundaries.mjs";
const hotelComparisonPreview=".github/workflows/cloudflare-pr302-preview.yml";
const hotelComparisonPreviewBlob="6aafb77d94a5287657799a183ccbd77aa85b58a7";
const hotelComparisonFiles=new Set([
 "src/app/api/hotels/options/route.ts",
 "src/components/hotel/HotelOptionSelector.tsx",
 "src/lib/travel/hotel-comparison.ts",
 "tests/hotel-comparison-options.test.mjs",
]);
const hotelComparisonWeb="src/app/hotels/page.tsx";
const hotelComparisonApp="src/app/app/hotels/page.tsx";
let hotelComparisonScope=false;
const hotelComparisonHead="feat/verified-hotel-transport-comparison";
if(paths.some(path=>hotelComparisonFiles.has(path))){
 // A match requires the checkout produced for the exact PR in the owned
 // repository. CI mirrors may rewrite transport URLs; inspect the origin
 // stored by actions/checkout rather than the effective fetch URL.
 const canonicalOrigin="https://github.com/p13780811-debug/GTH-tour-travels-booking";
 const readGit=(...args)=>{try{return git(...args).trim();}catch{return "";}};
 const origin=readGit("config","--local","--get","remote.origin.url");
 const ownedMain=readGit("rev-parse","--verify","refs/remotes/origin/main");
 const ownedHead=readGit("rev-parse","--verify","refs/remotes/origin/"+hotelComparisonHead);
 const pr302=readGit("rev-parse","--verify","refs/remotes/pull/302/merge");
 const checkedOut=readGit("rev-parse","--verify","HEAD");
 const proof={
  ownedOrigin:[canonicalOrigin,canonicalOrigin+".git"].includes(origin),
  mainBase:baseBranch==="main"&&!!ownedMain&&readGit("rev-parse","--verify","HEAD^1")===ownedMain,
  numberedMerge:!!pr302&&pr302===checkedOut,
  ownedBranch:!!ownedHead&&readGit("rev-parse","--verify","HEAD^2")===ownedHead,
 };
 hotelComparisonScope=Object.values(proof).every(Boolean);
 if(!hotelComparisonScope)console.warn("Hotel comparison checkout proof missing: "+Object.keys(proof).filter(name=>!proof[name]).join(", "));
}
function matchesHotelComparisonSnapshot(path){
 if(hotelComparisonScope&&path===hotelComparisonPreview)
  return git("hash-object","--",path).trim()===hotelComparisonPreviewBlob;
 return hotelComparisonScope&&hotelComparisonFiles.has(path)&&
  git("rev-parse",hotelComparisonSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(hotelComparisonScope){
 git("merge-base","--is-ancestor",hotelComparisonSnapshot,"HEAD");
 const exact=new Set([...hotelComparisonFiles,hotelComparisonWeb,hotelComparisonApp,hotelComparisonGuard,hotelComparisonPreview]);
 if(paths.includes(hotelComparisonPreview)&&!matchesHotelComparisonSnapshot(hotelComparisonPreview))
  throw Error("Hotel comparison preview control must match its reviewed exact blob");
 const drift=[...new Set(paths)].filter(path=>!exact.has(path));
 if(drift.length)throw Error("Hotel comparison contains unrelated paths: "+drift.join(", "));
 for(const path of hotelComparisonFiles)if(!matchesHotelComparisonSnapshot(path))throw Error("Hotel comparison candidate blob drift: "+path);
 const mountImport='import HotelOptionSelector from "@/components/hotel/HotelOptionSelector";\n';
 const webMount='<HotelOptionSelector key={"compare-"+currency} currency={currency}/>';
 const appMount='      <Suspense fallback={null}><HotelOptionSelector /></Suspense>\n\n';
 for(const [path,mount] of [[hotelComparisonWeb,webMount],[hotelComparisonApp,appMount]]){
  const current=readFileSync(path,"utf8");
  if(current.split(mountImport).length!==2||current.split(mount).length!==2||
   current.replace(mountImport,"").replace(mount,"")!==git("show","origin/main:"+path))
   throw Error("Only the reviewed comparison mount may change the hotel entry: "+path);
 }
 for(const path of [
  "src/app/api/hotels/booking/route.ts","src/app/api/hotels/discovery/route.ts","src/app/hotels/layout.tsx",
  "src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/NuiteeHotelsListWidget.tsx",
  "src/components/mobile/AppHotelBooking.tsx","src/lib/router/deepLinkFactory.ts",
  "src/lib/router/providerRegistry.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
  "src/lib/travel/klook-hotel-search.ts",
 ])if(readFileSync(path,"utf8")!==git("show","origin/main:"+path))throw Error("Hotel comparison cannot change existing provider, SDK or booking runtime: "+path);
 const endpoint=readFileSync("src/app/api/hotels/options/route.ts","utf8");
 if(!endpoint.includes('export function GET(request:Request)')||!endpoint.includes('"Cache-Control":"private, no-store"')||
  /export (?:async )?function (?:POST|PUT|PATCH|DELETE)\b|\bfetch\s*\(|process\.env|createClient/.test(endpoint))
  throw Error("Hotel options endpoint must stay a read-only private-no-store public-link resolver");
}

// PR #309 is the owner's single consolidated release, not a hotel-only change.
 // Its reviewed product tree is immutable. For the exact owner repository and
 // actual GitHub PR merge only, permit its reviewed per-blob delta. New changes,
 // any other branch, or future reviews still use the original allowlists.
// Reconciled owner-authorized PR309 snapshot includes latest dual-DB main and exact destination regressions.
const consolidatedSnapshot="1037026ecf4c62107e763f6470b1cde72a17079e";
const consolidatedPreview=".github/workflows/cloudflare-pr309-preview.yml";
const consolidatedPreviewBlob="c1012239a86242aae8992be15d90a115b2e4a8c1";
const consolidatedGuard="scripts/check-hotel-landing-boundaries.mjs";
const consolidatedScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&
 process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&
 process.env.GITHUB_REF==="refs/pull/309/merge"&&baseBranch==="main"&&
 process.env.GITHUB_HEAD_REF==="feat/public-partner-spotlight-20261205";
if(consolidatedScope){
 const origin=git("config","--local","--get","remote.origin.url").trim();
 if(!["https://github.com/p13780811-debug/GTH-tour-travels-booking","https://github.com/p13780811-debug/GTH-tour-travels-booking.git"].includes(origin)||
  git("rev-parse","HEAD^1").trim()!==git("rev-parse","origin/main").trim())
  throw Error("Consolidated review must be the exact owner-repository PR merge onto current main");
 git("merge-base","--is-ancestor",consolidatedSnapshot,"HEAD^2");
 const drift=[git("diff","--name-only",consolidatedSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")]
  .flatMap(text=>text.trim().split("\n").filter(Boolean)).filter(path=>path!==consolidatedGuard&&path!==consolidatedPreview);
 if(git("rev-parse","HEAD:"+consolidatedPreview).trim()!==consolidatedPreviewBlob||
  git("hash-object","--",consolidatedPreview).trim()!==consolidatedPreviewBlob)throw Error("Unreviewed consolidated preview workflow");
 if(drift.length)throw Error("Consolidated review differs from the pinned product snapshot: "+drift.join(", "));
 const protectedPaths=[
  "src/app/globals.css","src/app/layout.tsx","src/middleware.ts","middleware.ts","src/lib/router/deepLinkFactory.ts",
  "src/lib/security/rate-limit.ts","src/app/api/hotels/booking/route.ts","src/app/api/hotels/discovery/route.ts",
  "src/app/api/hotels/options/route.ts","src/app/hotels/page.tsx","src/app/app/hotels/page.tsx",
  "src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/HotelOptionSelector.tsx",
  "src/components/hotel/NuiteeHotelsListWidget.tsx","src/components/mobile/AppHotelBooking.tsx",
  "src/lib/router/providerRegistry.ts","src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
  "src/lib/travel/klook-hotel-search.ts","supabase","wrangler.toml","wrangler.jsonc",
 ];
 git("diff","--exit-code","origin/main","HEAD","--",...protectedPaths);
 const layout="src/app/hotels/layout.tsx",before=git("show","origin/main:"+layout);
 const oldLayout="export default function HotelTravelLayout({ children }: { children: React.ReactNode }) {\n  return <>{children}</>;";
 const spotLayout="export default function HotelTravelLayout({ children, spotlight }: { children: React.ReactNode; spotlight: React.ReactNode }) {\n  return <>{children}{spotlight}</>;";
 if(!before.includes(oldLayout)||readFileSync(layout,"utf8")!==before.replace(oldLayout,spotLayout))
  throw Error("Consolidated review can only append the spotlight outlet to the unchanged Hotel layout");
}
function matchesConsolidatedSnapshot(path){
 if(consolidatedScope&&path===consolidatedPreview)return git("hash-object","--",path).trim()===consolidatedPreviewBlob;
 return consolidatedScope&&path!==consolidatedGuard&&git("rev-parse",consolidatedSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}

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

if(placesCorsScope){for(const p of placesCorsFiles)allowed.add(p);for(const p of placesCorsGuards)allowed.add(p);}
// Owner-requested restoration of the documented native hotel SearchBar mount.
const originalHotelSearchScope=process.env.GITHUB_EVENT_NAME==="pull_request"&&process.env.GITHUB_REPOSITORY==="p13780811-debug/GTH-tour-travels-booking"&&process.env.GITHUB_BASE_REF==="main"&&process.env.GITHUB_HEAD_REF==="fix/nuitee-original-native-search-20261207";
const originalHotelSearchSnapshot="4c3d6e88d340028367681c4b5edcb427ed6650f8";
const originalHotelSearchFiles=new Set(["scripts/qa-hotel-landing.mjs","src/components/hotel/HotelBookingExperience.tsx","src/components/hotel/NativeHotelSearch.tsx","src/components/travel/ConnectedTravelWorkspace.tsx","tests/native-hotel-search-contract.test.mjs","tests/travel-hotels-direct-handoff.test.mjs"]);
const originalHotelSearchGuards=new Set(["scripts/check-connected-travel-boundaries.mjs","scripts/check-hotel-landing-boundaries.mjs"]);
function matchesOriginalHotelSearch(path){
 return originalHotelSearchScope&&originalHotelSearchFiles.has(path)&&git("rev-parse",originalHotelSearchSnapshot+":"+path).trim()===git("hash-object","--",path).trim();
}
if(originalHotelSearchScope){
 git("merge-base","--is-ancestor",originalHotelSearchSnapshot,"HEAD");
 const delta=git("diff","--name-only","origin/main","HEAD").trim().split("\n").filter(Boolean);
 if(delta.length!==originalHotelSearchFiles.size+originalHotelSearchGuards.size||delta.some(path=>!originalHotelSearchFiles.has(path)&&!originalHotelSearchGuards.has(path)))throw Error("Native hotel restoration exceeds exact scope");
 for(const path of originalHotelSearchFiles)if(!matchesOriginalHotelSearch(path))throw Error("Unreviewed native hotel restoration blob: "+path);
 const drift=[git("diff","--name-only",originalHotelSearchSnapshot,"HEAD"),git("diff","--name-only","HEAD"),git("ls-files","--others","--exclude-standard")].flatMap(s=>s.trim().split("\n").filter(Boolean));
 if(drift.some(path=>!originalHotelSearchGuards.has(path)))throw Error("Unexpected native hotel restoration drift");
 const travelPath="src/components/travel/ConnectedTravelWorkspace.tsx";
 const priorTravel=git("show","origin/main:"+travelPath).trimEnd();
 const currentTravel=readFileSync(travelPath,"utf8").trimEnd();
 if(currentTravel!==priorTravel.replace("currency={draft.currency} directHandoff />","currency={draft.currency} directHandoff nativeSearch={false} />"))throw Error("Travel workspace may only explicitly preserve its existing mount");
 git("diff","--exit-code","origin/main","HEAD","--","src/app/globals.css","src/middleware.ts","src/app/middleware.ts","src/lib/security","src/lib/router","src/lib/travel/hotel-whitelabel.ts","src/components/hotel/NuiteeHotelsListWidget.tsx","src/app/hotels/direct",".github/workflows");
}

if(originalHotelSearchScope){for(const path of originalHotelSearchFiles)allowed.add(path);for(const path of originalHotelSearchGuards)allowed.add(path);}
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

if(directMarketplaceScope){
 for(const p of directMarketplaceFiles)allowed.add(p);
 for(const p of directMarketplaceGuards)allowed.add(p);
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

const outside=[...new Set(paths)].filter(path=>!allowed.has(path)&&!reviewedPublicHandoffs.has(path)&&!reviewedGrowthFiles.has(path)&&!isExactReviewedBrandBlob(path)&&!matchesPinnedIntegrationSnapshot(path)&&!matchesPinnedSeoBlob(path)&&!matchesDeepLinkSnapshot(path)&&!matchesTask03Snapshot(path)&&!matchesTask03IdentitySnapshot(path)&&!matchesTask03CanonicalSnapshot(path)&&!matchesTask05Snapshot(path)&&!matchesTask06Snapshot(path)&&!matchesTenderRuntimeSnapshot(path)&&!matchesHotelComparisonSnapshot(path)&&!matchesConsolidatedSnapshot(path)&&!matchesFlight320Snapshot(path)&&!(flight320Scope&&flight320Guards.has(path))&&!matchesArrivalSnapshot(path)&&!(arrivalScope&&arrivalGuards.has(path))&&!matchesHotelParitySnapshot(path)&&!(hotelParityScope&&hotelParityGuards.has(path))&&!matchesHotelCountrySnapshot(path)&&!(hotelCountryScope&&hotelCountryGuards.has(path))&&!matchesNativeWidgetSnapshot(path)&&!(nativeWidgetScope&&nativeWidgetGuards.has(path)));
if(outside.length)throw Error("Unreviewed integration changes or unrelated paths:\n"+outside.join("\n"));
const reviewed=git("show","42c7141a73131b42a02e1be2d530ef676d813da0:src/app/globals.css").replace(/^(html\.gth-hotel-widget-root\.dark body\.gth-hotel-search-widget \.search-bar ):is\(([^)]+)\)/gm,(_,prefix,selectors)=>selectors.split(",").map(selector=>prefix+selector.trim()).join(",\n"));
if(readFileSync("src/app/globals.css","utf8")!==reviewed)throw Error("Shared CSS must match PR #181 with its two selector lists expanded for the unchanged scope checker");
const rate=readFileSync("src/lib/security/rate-limit.ts","utf8").replace(' | "hotel_content"','').replace('  hotel_content: { minute: 30, day: 1000, globalMinute: 30, globalDay: 1000 },\n','');
if(tenderRuntimeScope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","origin/main:src/lib/security/rate-limit.ts")||current!==git("show",tenderRuntimeSnapshot+":src/lib/security/rate-limit.ts"))throw Error("Tender runtime correction cannot change approved or current main limiter");
}else if(task06Scope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","origin/main:src/lib/security/rate-limit.ts"))throw Error("TASK-06 cannot change current main limiter");
}else if(task05Scope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","48b2a9e30dfdd12edcdfa3175903210be49e5545:src/lib/security/rate-limit.ts")||current!==git("show","origin/main:src/lib/security/rate-limit.ts"))throw Error("TASK-05 cannot change the approved or current main limiter");
}else if(task03CanonicalScope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","b0790f86b6413ae833fac17c252a9aa13df063c2:src/lib/security/rate-limit.ts")||current!==git("show","origin/main:src/lib/security/rate-limit.ts"))throw Error("TASK-03 canonical cannot change the approved or current main limiter");
}else if(task03IdentityScope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","149c0049dd7a0e84c5c7649284c457ff612a94c4:src/lib/security/rate-limit.ts")||current!==git("show","origin/main:src/lib/security/rate-limit.ts"))throw Error("TASK-03 cannot change the approved or current main limiter");
}else if(task03Scope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show","1cd63ec26227cc1492fa0c3b37a021dd45d15fdb:src/lib/security/rate-limit.ts")||current!==git("show","origin/main:src/lib/security/rate-limit.ts"))throw Error("TASK-03A cannot change the approved or current main limiter");
}else if(deepLinkScope){
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show",diffBase+":src/lib/security/rate-limit.ts"))throw Error("Deep-link integration cannot change current main limiter");
}else if(migrationScope){
 // Cloudflare ingress identity is the sole reviewed migration limiter delta;
 // policy limits, Redis script and fail-closed behavior are unchanged.
 const current=readFileSync("src/lib/security/rate-limit.ts","utf8");
 if(current!==git("show",migrationSnapshot+":src/lib/security/rate-limit.ts"))
  throw Error("Migration limiter differs from pinned ingress implementation");
 const mainRate=git("show","origin/main:src/lib/security/rate-limit.ts");
 const policies=s=>s.slice(s.indexOf("const POLICIES:"),s.indexOf("export const LIMIT_SCRIPT"));
 if(!policies(mainRate)||policies(current)!==policies(mainRate))
  throw Error("Migration cannot change existing rate limit policies");
}else if(hotelComparisonScope||consolidatedScope||flight320Scope||arrivalScope||hotelParityScope||hotelCountryScope||nativeWidgetScope||directMarketplaceScope||originalHotelSearchScope||placesCorsScope){
 const limiter="src/lib/security/rate-limit.ts";
 const reviewedLimiterParent="9b5eda2edf1893fd2dbdb48ee3ec3584c1daa26a";
 const current=readFileSync(limiter,"utf8");
 if(current!==git("show","origin/main:"+limiter)||current!==git("show",reviewedLimiterParent+":"+limiter))
  throw Error("Reviewed release cannot change the audited or current main limiter");
 const policies=text=>text.slice(text.indexOf("const POLICIES:"),text.indexOf("export const LIMIT_SCRIPT"));
 const historical=policies(git("show",baseline+":"+limiter));
 if(!historical||policies(rate)!==historical)throw Error("Reviewed release cannot change historical limiter policies");
}else if(rate!==git("show",baseline+":src/lib/security/rate-limit.ts"))throw Error("Only the new hotel metadata refresh budget may extend existing limiter policies");
for(const path of ["tests/revenue-growth-staging-20261104.test.mjs","tests/12go-official-search.test.mjs"]){
 // Current PRs must preserve the supplier-related tests byte-for-byte as in
 // their target branch; the historical hostname-only transform remains for
 // the original release branch comparison.
 const original=baseBranch?git("show",diffBase+":"+path):
  git("show",baseline+":"+path).replaceAll('gthproglobal\\.nuitee\\.link','hotel\\.gthproglobal\\.com').replaceAll('nuitee\\.link','hotel\\.gthproglobal\\.com');
 if(readFileSync(path,"utf8")!==original&&!(path==="tests/12go-official-search.test.mjs"&&(matchesConsolidatedSnapshot(path)||matchesFlight320Snapshot(path))))throw Error("Only reviewed supplier test expectations may change");
}
console.log("PASS: branch-scoped public hotel and ticket navigation diff is allowlisted, while shared CSS, provider SDK, security/rate budgets and historical invariants remain protected.");
