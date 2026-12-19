import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {load} from "./helpers/load-local-media.mjs";

const {marketplaceRows,featuredHubPhotos}=load("src/components/marketplace/catalog.ts");
const {resolveBanners}=load("src/lib/partners/resolve-banners.ts");
const {createMediaResolverSession,imageIdentity}=load("src/lib/media/mediaFactory.ts");
const {withDestinationPhotoOriginals,normalizedPhotoOriginal}=load("src/lib/media/destinationPhotoPool.ts");
const cards=page=>marketplaceRows(page).flatMap(row=>row.cards);
const utc=Date.parse("2026-12-19T02:00:00Z");

function verifyNoDuplicates(paths){
 const bytes=new Set(),identities=new Set();
 for(const path of paths){
  const content=readFileSync("public"+path);
  const hash=createHash("sha256").update(content).digest("hex");
  const identity=imageIdentity(path)?.identity;
  assert.ok(identity&&!identities.has(identity),path);
  assert.ok(!bytes.has(hash),path);
  bytes.add(hash);identities.add(identity);
 }
}

test("Travel and Hotels render unique Bangkok and Paris photos without hiding their linked cards",()=>{
 for(const page of ["hotels","travel"]){
  const offers=resolveBanners(page,undefined,utc);
  assert.ok(offers.some(({campaign})=>campaign.id==="klook"));
  const guide=cards(page).find(c=>c.city==="Paris");
  assert.equal(guide.href,"/destinations/paris?country=France");
  assert.equal(guide.photo.credit.subject,"Louvre, Paris");
  verifyNoDuplicates([...offers.map(offer=>offer.photo.url),...cards(page).map(c=>c.photo.url)]);
  if(page==="travel"){
   const bangkok=cards(page).find(c=>c.city==="Bangkok");
   assert.equal(bangkok.href,"/destinations/bangkok?country=Thailand");
   assert.match(bangkok.photo.credit.subject,/Wat Arun.*Bangkok/);
  }
 }
});

test("Destination guide photos, airport cards and affiliate banners use separate originals before hydration",()=>{
 const shelf=cards("destinations"), flagged=featuredHubPhotos();
 const reserved=[...flagged,...shelf.map(c=>c.photo.url)];
 const offers=resolveBanners("destinations",withDestinationPhotoOriginals(createMediaResolverSession(reserved)),utc);
 verifyNoDuplicates([...reserved,...offers.map(c=>c.photo.url)]);
 assert.equal(offers.length,resolveBanners("destinations",undefined,utc).length);
 const credits=[...shelf,...offers].map(c=>normalizedPhotoOriginal(c.photo.credit?.sourcePage??"")).filter(Boolean);
 assert.equal(new Set(credits).size,credits.length);
 const routes=["dxb","sin","bom","ccu","lhr","hnd","bkk","cdg","mel"];
 for(const code of routes)assert.ok(shelf.some(c=>c.href==="/travel/airports/"+code),code);
 assert.match(readFileSync("src/app/destinations/layout.tsx","utf8"),/mediaSession=\{destinationMarketplaceMedia\(\).spotlightSession\}/);
});

test("Kolkata airport discovery can use Victoria Memorial without replacing Eden Gardens in flight arrivals",()=>{
 const {selectArrivalPhotos}=load("src/lib/flights/arrival-photos.ts");
 const {locationPhotoCandidates}=load("src/lib/media/locationMedia.ts");
 const city={city:"Kolkata",country:"IN"};
 assert.deepEqual(Array.from(locationPhotoCandidates(city),photo=>photo.path),["/images/locations/kolkata--1.webp"]);
 assert.ok(locationPhotoCandidates(city,true).some(photo=>photo.path==="/images/locations/kolkata--2.webp"));
 const tile=cards("destinations").find(card=>card.href==="/travel/airports/ccu");
 assert.equal(tile.photo.url,"/images/locations/kolkata--2.webp");
 assert.equal(tile.photo.credit.subject,"Victoria Memorial, Kolkata");
 const arrival=selectArrivalPhotos(withDestinationPhotoOriginals(createMediaResolverSession()),{city:"Kolkata",countryCode:"IN",code:"CCU"});
 assert.deepEqual(Array.from(arrival.offers,photo=>photo?.url),["/images/locations/kolkata--1.webp","/images/locations/eden-gardens--1.webp"]);
 assert.equal(arrival.tour?.representative,true);
});

test("Train's server-rendered shelf keeps the Paris card without reusing the offer banner photo",()=>{
 const offers=resolveBanners("train",undefined,utc);
 const guide=cards("train").find(card=>card.city==="Paris");
 assert.equal(guide.photo.credit.subject,"Louvre, Paris");
 verifyNoDuplicates([...offers.map(offer=>offer.photo.url),...cards("train").map(card=>card.photo.url)]);
});

test("Cars and Transfers keep all airport cards with reviewed images distinct from the offers",()=>{
 for(const page of ["cars","transfers"]){
  const shelf=cards(page);
  const offers=resolveBanners(page,undefined,utc);
  for(const iata of ["dxb","ccu","lhr","hnd"])assert.ok(shelf.some(card=>card.href==="/travel/airports/"+iata),iata);
  verifyNoDuplicates([...offers.map(offer=>offer.photo.url),...shelf.map(card=>card.photo.url)]);
 }
});

test("Flights keeps airport cards without reusing the page's offer-banner photos",()=>{
 const session=withDestinationPhotoOriginals(createMediaResolverSession());
 const offers=resolveBanners("flights",session,utc);
 assert.equal(offers.length,5,"The offers must remain available");
 const shelf=marketplaceRows("flights",[...session.usedUrls()]).flatMap(row=>row.cards);
 for(const iata of ["sin","ccu","lhr","hnd"])assert.ok(shelf.some(card=>card.href==="/travel/airports/"+iata),iata);
 verifyNoDuplicates([...offers.map(offer=>offer.photo.url),...shelf.map(card=>card.photo.url)]);
 const flightPage=readFileSync("src/app/flights/page.tsx","utf8");
 assert.match(flightPage,/resolveBanners\("flights",media\.session\)/);
 assert.match(flightPage,/<ContextualPromoBannerStrip placement="flights" cards=\{offerBanners\}/);
 assert.match(flightPage,/<VisualMarketplace page="flights" reservedPhotos=\{reservedPhotos\}/);
 assert.doesNotMatch(readFileSync("src/app/flights/layout.tsx","utf8"),/<VisualMarketplace/);
});
