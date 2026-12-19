import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
const cache=new Map();
function load(file){
 const target=path.resolve(file);if(cache.has(target))return cache.get(target).exports;
 if(target.endsWith('.json'))return {default:JSON.parse(readFileSync(target,'utf8'))};
 const loadedModule={exports:{}};cache.set(target,loadedModule);
 const require=specifier=>{
  const raw=specifier.startsWith('@/')?path.resolve('src',specifier.slice(2)):path.resolve(path.dirname(target),specifier);
  const next=[raw,raw+'.ts',raw+'.json'].find(file=>existsSync(file));if(!next)throw Error('Unexpected dependency '+specifier);return load(next);
 };
 vm.runInNewContext(ts.transpileModule(readFileSync(target,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:loadedModule,exports:loadedModule.exports,require,URL,URLSearchParams,process:{env:{}}});return loadedModule.exports;
}
const locations=load('src/lib/media/locationMedia.ts');
const factory=load('src/lib/media/mediaFactory.ts'),photos=load('src/lib/media/appMedia.ts'),registry=load('src/lib/media/mediaRegistry.ts');
test('The app Home uses an already approved licensed WebP, never AI artwork',()=>{
 assert.equal(photos.APP_HOME_MEDIA.kind,'licensed-editorial');
 assert.equal(photos.APP_HOME_MEDIA.credit.reviewStatus,'approved');
 assert.ok(photos.APP_HOME_PHOTO.endsWith('.webp'));
 assert.ok(!photos.APP_HOME_PHOTO.includes('/luxury/'));
 assert.ok(existsSync('public'+photos.APP_HOME_PHOTO));
});
test('An existing city photo requires the exact city/country pair; a wrong country or missing photo stays empty',()=>{
 assert.equal(photos.appCityPhoto('Kolkata','IN'),'/images/locations/kolkata--1.webp');
 assert.equal(photos.appCityPhoto('London','CA'),null);
 assert.equal(photos.appCityPhoto('Melbourne','AU'),'/images/locations/melbourne--1.webp');
 assert.equal(photos.appCityPhoto('Cape Town','ZA'),'/images/locations/cape-town--1.webp','An independently reviewed Cape Town source replaces the known wrong legacy photograph');
 assert.equal(photos.appCityPhoto('London','GB'),'/images/locations/london--1.webp');
});
test('The same photograph and its WebP derivative share one central identity',()=>{
 assert.equal(registry.staticAssetIdentity('/images/cities/kolkata.jpg'),registry.staticAssetIdentity('/images/app/kolkata-420.webp'));
 const session=factory.createMediaResolverSession();
 assert.equal(session.claimExisting('original',['/images/cities/kolkata.jpg']),'/images/cities/kolkata.jpg');
 assert.equal(session.claimExisting('different-card',['/images/app/kolkata-420.webp']),null);
 assert.equal(session.usedAssets().size,1);
});
test('Different cities receive different source files; session retries remain stable',()=>{
 const session=factory.createMediaResolverSession();
 const kolkata=photos.claimAppCityPhoto(session,'kolkata','Kolkata','IN');
 const mumbai=photos.claimAppCityPhoto(session,'mumbai','Mumbai','IN');
 assert.ok(kolkata&&mumbai);assert.notEqual(kolkata,mumbai);
 assert.equal(photos.claimAppCityPhoto(session,'kolkata','Kolkata','IN'),kolkata);
});
test('Compact app module pictures use central real media, with Commons credits on transport photos',()=>{
 for(const title of ['Flights','Transfers','Train','Bus','Cruises','Real Estate','Tenders','Tours','Hotels','Travel protection']){
  const selected=photos.appModulePhoto(title,'');
  assert.equal(selected.kind,'licensed-editorial');assert.equal(selected.credit.source,'Wikimedia Commons');
  assert.ok(selected.url.endsWith('.webp'));assert.ok(!selected.url.includes('/luxury/'));
 }
});
test('AI source paths cannot be promoted through the app photo card',()=>{
 assert.equal(photos.appExistingPhoto('/images/luxury/tickets.webp'),null);
 assert.equal(photos.appExistingPhoto('/images/app/goa.webp'),'/images/locations/goa--1.webp');
 assert.equal(photos.appExistingPhoto('https://evil.test/photo.jpg'),null);
});
test('The app record renderer has no illustration/stock fallback or invented verified badge',()=>{
 const source=readFileSync('src/components/mobile/AppRecordPhoto.tsx','utf8');
 assert.ok(!/Illustrative visual|Guide artwork|Verified photo|bg-black|text-white/.test(source));
 assert.ok(source.includes('failed!==source'));
});

test('All current venues have one reviewed exact venue photo and no city substitution',()=>{
 const {stadiums}=load('src/lib/travel/stadiums.ts');
 assert.equal(stadiums.length,11);
 const session=factory.createMediaResolverSession();
 for(const venue of stadiums){
  const photo=locations.resolveLocationPhoto(session,venue.slug,{city:venue.city,country:venue.countryCode,venue:venue.slug});
  assert.ok(photo,'Missing '+venue.slug);assert.equal(photo.credit.entity.slug,venue.slug);assert.equal(photo.credit.entity.kind,'venue');
  assert.notEqual(photo.url,photos.appCityPhoto(venue.city,venue.countryCode));
  assert.equal(locations.locationPhotoCandidates({city:venue.city,country:'ZZ',venue:venue.slug}).length,0);
  assert.equal(locations.locationPhotoCandidates({city:'Unknown city',country:venue.countryCode,venue:venue.slug}).length,0);
 }
 assert.equal(session.usedAssets().size,11);
});
test('Licensed location files match their reviewed bytes, source identity and attribution',async()=>{
 const {createHash}=await import('node:crypto');
 const manifest=JSON.parse(readFileSync('src/lib/media/location-assets.json','utf8'));
 assert.equal(locations.approvedLocationPhotos.length, manifest.assets.length);
 assert.ok(locations.approvedLocationPhotos.length>=34);
 const used=new Set();
 for(const photo of locations.approvedLocationPhotos){
  const bytes=readFileSync('public'+photo.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),photo.sha256);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),photo.gitBlob);
  assert.equal(bytes.length,photo.bytes);assert.ok(!used.has(photo.sha256));used.add(photo.sha256);
  assert.ok(photo.author&&photo.sourcePage&&photo.licenseUrl&&photo.reviewedAt);
  assert.ok(photo.modifications.includes('Adaptation licensed under'));
 }
});
test('A second venue/card cannot reuse a photo, and absent venues never use city stock',()=>{
 const session=factory.createMediaResolverSession();
 const input={city:'Kolkata',country:'IN',venue:'eden-gardens'};
 assert.ok(locations.resolveLocationPhoto(session,'first',input));assert.equal(locations.resolveLocationPhoto(session,'second',input),null);
 assert.equal(locations.resolveLocationPhoto(session,'missing',{...input,venue:'unknown-venue'}),null);
 const source=readFileSync('src/components/mobile/AppMatchday.tsx','utf8');
 assert.ok(!source.includes('claimAppCityPhoto'));assert.ok(!source.includes('City view'));assert.ok(source.includes('localVenue(initialArea)'));
});

test('App category photography is opt-in and cannot change public-page selections',()=>{
 const session=factory.createMediaResolverSession();
 assert.equal(session.resolve({slug:'public-property',category:'property'}),null);
 assert.ok(session.resolve({slug:'app-property',category:'property',scope:'app'}));
});

test('Destination banner and Paris city card have distinct approved source photos',()=>{
 const hero=photos.appModulePhoto('Destinations','');
 assert.ok(hero);assert.notEqual(hero.url,photos.appCityPhoto('Paris','FR'));
 assert.equal(hero.credit.entity.city,'Paris');assert.equal(hero.credit.entity.country,'FR');
});

test('The app planner uses source-matched photos without changing its booking plan',()=>{
 const planner=load('src/lib/travel/package-planner.ts');
 const allocation=photos.appPackagePhotos(planner.PACKAGE_DESTINATIONS,planner.PACKAGE_SERVICES,{city:'Tokyo',trip:{country:'JP'}});
 const items=allocation.credits.filter(Boolean);
 assert.equal(new Set(items.map(p=>p.identity)).size,items.length);
 for(const place of planner.PACKAGE_DESTINATIONS){assert.ok(allocation.presets[place.airport]?.url,'Missing preset '+place.city);}
 assert.ok(allocation.form.flight&&allocation.form.hotel&&allocation.form.experience&&allocation.form.transfer);
 const wrapper=readFileSync('src/components/mobile/AppPackagePlanner.tsx','utf8');assert.match(wrapper,/<TravelPackagePlanner[^>]+appMode/);
 const source=readFileSync('src/components/travel/TravelPackagePlanner.tsx','utf8');
 assert.match(source,/appMode=false/);assert.match(source,/buildPackagePlan\(draft\)/);assert.match(source,/href=\{leg.href\}/);
});

test('Three approved property hero photos remain isolated from travel discovery',()=>{
 assert.equal(locations.approvedPropertyHeroPhotos.length,3);
 for(const photo of locations.approvedPropertyHeroPhotos){
  assert.equal(locations.locationPhotoCandidates({city:photo.entity.city,country:photo.entity.country}).some(item=>item.path===photo.path),false);
 }
});
