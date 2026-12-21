import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {load} from "./helpers/load-local-media.mjs";
const {marketplaceRows,placements}=load("src/components/marketplace/catalog.ts");

for(const page of Object.keys(placements)){
  test(page+" shares the photo marketplace with unique destinations and real local assets",()=>{
    const entry=page==="destinations"||page==="real-estate"?"template":"layout";
    const source=readFileSync("src/app/"+page+"/"+entry+".tsx","utf8");
    const reserved=page==="transport"?["/images/locations/paris--1.webp"]:[];
    if(page==="transport"){
      assert.match(source,/resolveBanners\("transport"\)\.map\(\(\{photo\}\)=>photo\.url\)/);
      assert.match(source,/<VisualMarketplace page="transport" reservedPhotos=\{reservedPhotos\}\/>/);
    } else assert.ok(source.includes('<VisualMarketplace page="'+page+'"/>'));
    const rows=marketplaceRows(page,reserved);
    assert.equal(rows.length,placements[page].length);
    const hashes=new Set(reserved.map(url=>createHash("sha256").update(readFileSync("public"+url)).digest("hex"))),links=new Set();
    for(const row of rows){
      assert.ok(row.cards.length>=(page==="real-estate"?3:6),row.id);
      if(page==="real-estate")assert.ok(row.cards.every(card=>!card.href.includes("/registry")));
      for(const {photo,href} of row.cards){
        assert.match(photo.url,/^\/(images|brand|media)\//);
        const hash=createHash("sha256").update(readFileSync("public"+photo.url)).digest("hex");
        assert(!hashes.has(hash),photo.url);hashes.add(hash);
        assert(!links.has(href),href);links.add(href);
        const url=new URL(href,"https://www.gthproglobal.com");
        assert.equal(url.origin,"https://www.gthproglobal.com");
        assert.notEqual(href,"/"+page);
        const route=url.pathname.replace(/^\/destinations\/[^/]+$/,"/destinations/[slug]")
          .replace(/^\/stadiums\/[^/]+$/,"/stadiums/[slug]")
          .replace(/^\/travel\/airports\/[^/]+$/,"/travel/airports/[iata]");
        assert.ok(existsSync("src/app"+route+"/page.tsx"),route);
        if(page==="real-estate"||page==="tender")assert.ok(href.startsWith("/"+page));
      }
    }
  });
}

test("reserve existing landing photography before the first client render",()=>{
  for(const [page,used] of [
    ["real-estate",["/images/real-estate.jpg","/images/luxury/property.webp","/brand/property-story.jpg"]],
    ["travel",["/images/transport/flights-02.webp","/images/transport/cars-02.webp"]],
    ["bus",["/images/locations/paris--1.webp"]],
  ]){
    const reserved=new Set(used.map(url=>createHash("sha256").update(readFileSync("public"+url)).digest("hex")));
    for(const row of marketplaceRows(page))for(const {photo} of row.cards){
      assert.ok(!reserved.has(createHash("sha256").update(readFileSync("public"+photo.url)).digest("hex")),photo.url);
    }
  }
});
