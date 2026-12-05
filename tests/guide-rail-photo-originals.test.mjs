import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";

const source=readFileSync(new URL("../src/lib/travel/guideRailPhotos.ts",import.meta.url),"utf8");
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
const {guideCommonsFile,reviewedGuideRailPhoto}=await import("data:text/javascript;base64,"+Buffer.from(outputText).toString("base64"));

const guide={slug:"paris",city:"Paris",countryCode:"FR"};
const file="Panorama_of_the_Paris_Skyline_4.jpg";
const origin="https://upload.wikimedia.org/wikipedia/commons/";
const published={guide_slug:"paris",source_page:"https://commons.wikimedia.org/wiki/File:"+file,image_url:origin+"2/2c/"+file,alt_text:"unreviewed alt"};
test("guide rails deduplicate an original and its encoded/tracked Wikimedia thumbnail",()=>{
 const original=reviewedGuideRailPhoto(guide,published);
 const thumb=reviewedGuideRailPhoto(guide,{...published,
  source_page:"https://commons.wikimedia.org/wiki/File%3A"+file.replaceAll("_","%20")+"?utm_campaign=tracking",
  image_url:origin+"thumb/2/2c/"+file+"/960px-"+file+"?utm_source=test"});
 assert.equal(original.file,file);
 assert.equal(thumb.file,original.file);
 assert.match(original.photo.alt_text,/Paris rooftops/);
 assert.equal(guideCommonsFile(published.source_page),original.file);
});
test("review rejects wrong country, city, source filename, hash path, or guide identity",()=>{
 assert.equal(reviewedGuideRailPhoto({...guide,countryCode:"US"},published),null);
 assert.equal(reviewedGuideRailPhoto({...guide,city:"London"},published),null);
 assert.equal(reviewedGuideRailPhoto(guide,{...published,guide_slug:"france"}),null);
 assert.equal(reviewedGuideRailPhoto(guide,{...published,source_page:published.source_page.replace(file,"London.jpg")}),null);
 assert.equal(reviewedGuideRailPhoto(guide,{...published,image_url:origin+"9/99/"+file}),null);
 assert.equal(reviewedGuideRailPhoto(guide,{...published,image_url:published.image_url.replace("upload.wikimedia.org","example.com")}),null);
 assert.equal(reviewedGuideRailPhoto(guide,{...published,image_url:origin+"thumb/2/2c/"+file+"/960px-London.jpg"}),null);
});
test("a city original cannot be reused for a country editorial card",()=>{
 assert.equal(reviewedGuideRailPhoto({slug:"france",countryCode:"FR",city:null},{...published,guide_slug:"france"}),null);
});
