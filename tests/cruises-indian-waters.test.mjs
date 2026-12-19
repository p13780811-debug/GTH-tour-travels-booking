import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const ui=readFileSync('src/components/travel/IndianWaters.tsx','utf8');
const page=readFileSync('src/app/cruises/page.tsx','utf8');
const original=readFileSync('src/lib/travel/cruises.ts','utf8');

test('India block is isolated and existing international cruise catalogue is retained',()=>{
 assert.ok(page.includes('from "@/components/travel/IndianWaters";'));
 assert.match(page,/<IndianWaters options=\{selectedIndia\} mediaSession=\{mediaSession\}\/>/);
 assert.match(original,/disney-adventure-3-nights/);
 assert.match(original,/singapore-river-cruise/);
 assert.equal((original.match(/sourceUrl:"https:\/\/www\.klook\.com/g)||[]).length,7);
});
test('six Indian photo cards with exact matched cruise products and no generic Klook fallbacks',()=>{
 for(const slug of ['goa-mandovi-dinner','kerala-alleppey-houseboat','mumbai-harbour','lakshadweep-cruises','kolkata-river-cruises','andaman-cruises'])assert.ok(ui.includes(slug),slug);
 assert.match(ui,/activity\/185166-goa-lexicon-dinner-cruise/);
 assert.match(ui,/activity\/6620-alleppey-backwater-cruise-by-houseboat-cochin/);
 assert.ok(!ui.includes("partnerSearchHref"));
 assert.match(ui,/mumbai-private-sailing-yacht-cruise-with-snacks-t1142848/);
 assert.match(ui,/kolkata-hooghly-river-sunset-cruise-with-snacks-drinks-t1250175/);
 assert.match(ui,/A matching cruise or sailing is not guaranteed/);
 assert.match(ui,/buildCruiseProviderSearch/);
});
test('no pricing, fake images or unapproved new affiliate provider',()=>{
 assert.ok(!ui.includes('₹'));
 assert.match(ui,/<IndianCruiseArtwork source=\{image\}/);
 const artwork=readFileSync('src/components/travel/IndianCruiseArtwork.tsx','utf8');
 assert.match(artwork,/<Image/);
 assert.match(artwork,/usingBackup\?backup\.path:source/);
 assert.doesNotMatch(ui,/Special:FilePath/);
 assert.match(ui,/claimExisting\("cruise:india:"\+option.slug,\[option.photo.path\]\)/);
 assert.match(ui,/Indian cruise photo credits/);

 assert.ok(ui.includes("www.getyourguide.com"));
 assert.match(ui,/https:\/\/gyg\.me\/ZzIrHzQ9/);
 assert.match(ui,/partner_id=DF3NBKA&utm_medium=online_publisher&cmp=gthpro_cruises_kolkata/);
 assert.match(ui,/tracked referrals are not configured for this card/);
 assert.match(ui,/campaign_id:"137"/);
 assert.match(ui,/marker:"417668"/);
 assert.match(ui,/noopener noreferrer sponsored/);
});

test('GetYourGuide analyzer is scoped to cruises; approved root integrations remain untouched',()=>{
 const layout=readFileSync('src/app/cruises/layout.tsx','utf8');
 const root=readFileSync('src/app/layout.tsx','utf8');
 assert.equal(layout.split('pa.umd.production.min.js').length-1,1);
 assert.ok(layout.includes('data-gyg-partner-id="DF3NBKA"'));
 assert.ok(!root.includes('pa.umd.production.min.js'));
 assert.ok(root.includes('id="gth-impact-stat"'));
 assert.ok(root.includes('id="gth-travelpayouts-drive"'));
});
test('search sends new destinations to tracked GYG results and allows selected Klook',()=>{
 const search=readFileSync('src/lib/travel/cruise-provider-search.ts','utf8');
 assert.match(search,/https:\/\/www\.getyourguide\.com\/s\//);
 assert.ok(search.includes('DF3NBKA'));
 assert.ok(search.includes('gthpro_cruises_search'));
 assert.ok(search.includes('buildPartnerSearch'));
 assert.ok(page.includes('Search provider'));
 assert.ok(page.includes('buildCruiseProviderSearch'));
});


test('one unified search filters India cards, links exact products and keeps mobile inputs readable',()=>{
 assert.match(ui,/export const indianWaterOptions/);
 assert.match(ui,/export function filterIndianWaters/);
 assert.match(ui,/export function indianCruiseHref/);
 assert.match(ui,/indianCruiseHref\(option\)/);
 assert.match(page,/selectedIndia=valid\?filterIndianWaters\(destination,type\)/);
 assert.match(page,/<IndianWaters options=\{selectedIndia\} mediaSession=\{mediaSession\}\/>/);
 assert.match(page,/indianCruiseHref\(namedIndia\)/);
 assert.match(page,/\/go\/cruises\/\$\{namedInternational.slug\}/);
 assert.match(page,/grid-cols-1 items-end gap-3/);
 assert.match(page,/13 matching cruise options|selected.length\+selectedIndia.length/);
 assert.match(ui,/View \$\{option.title\} on the provider/);
 assert.match(page,/View booking options for \$\{item.title\}/);
});

test('six local Indian cruise photos are distinct and include exact source and adaptation credits',()=>{
 const media=Object.values(JSON.parse(readFileSync('src/data/indian-cruise-media.json','utf8')));
 const index=JSON.parse(readFileSync('src/lib/media/local-asset-index.json','utf8'));
 assert.equal(media.length,6);
 assert.equal(new Set(media.map(photo=>photo.sha256)).size,6);
 assert.equal(new Set(media.map(photo=>photo.sourceUrl)).size,6);
 for(const photo of media){
  assert.match(photo.path,/^\/images\/cruises\/india-[a-z]+\.webp$/);
  const bytes=readFileSync("public"+photo.path);
  assert.equal(bytes.toString("ascii",8,12),"WEBP");
  assert.ok(bytes.length>0&&bytes.length<=175000);
  assert.equal(photo.sha256,createHash("sha256").update(bytes).digest("hex"));
  assert.equal(index[photo.path],createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"));
  assert.match(photo.sourceUrl,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  assert.match(photo.licenseUrl,/^https:\/\/creativecommons\.org\/licenses\/by(?:-sa)?\//);
  assert.ok(photo.author&&photo.alt&&photo.modifications.includes(photo.license));
 }
});

test('cruise fallback is a separate, local, explicitly generated editorial illustration',()=>{
 const fallback=JSON.parse(readFileSync('src/data/indian-cruise-illustration.json','utf8'));
 const photos=Object.values(JSON.parse(readFileSync('src/data/indian-cruise-media.json','utf8')));
 const index=JSON.parse(readFileSync('src/lib/media/local-asset-index.json','utf8'));
 const art=readFileSync('public'+fallback.path);
 assert.equal(fallback.kind,'ai-generated-editorial-fallback');
 assert.match(fallback.label,/AI-generated illustration, not the booked vessel/);
 assert.ok(photos.every(photo=>photo.path!==fallback.path&&photo.sha256!==fallback.sha256));
 assert.equal(art.toString('ascii',8,12),'WEBP');
 assert.equal(art.length,fallback.bytes);
 assert.ok(art.length>0&&art.length<30000);
 assert.equal(createHash('sha256').update(art).digest('hex'),fallback.sha256);
 assert.equal(index[fallback.path],createHash('sha1').update('blob '+art.length+'\0').update(art).digest('hex'));
});
