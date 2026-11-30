import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {previewHotelSnapshot} from "../src/lib/travel/hotel-preview-snapshot.ts";
test("real dated Kolkata supplier records are scoped, expire, and never expose rates",()=>{
 const now=Date.parse("2026-11-30T12:00:00Z"),scope={country:"IN",city:"Kolkata",page:1};
 const result=previewHotelSnapshot(scope,now);
 assert.equal(result.items.length,4);assert.equal(result.stale,true);
 assert.ok(result.items.every(h=>h.city==="Kolkata"&&h.country==="IN"&&/^lp[0-9a-f]+$/.test(h.id)&&h.image.startsWith("https://")));
 assert.ok(!JSON.stringify(result).includes('"price"'));
 for(const invalid of [{...scope,city:"Mumbai"},{...scope,country:"GB"},{...scope,page:2}])assert.equal(previewHotelSnapshot(invalid,now),null);
 assert.equal(previewHotelSnapshot(scope,Date.parse("2026-12-07T00:00:00Z")),null);
 const worker=readFileSync("scripts/cloudflare-hotel-content.mjs","utf8");
 assert.match(worker,/VERCEL_ENV==="preview"\?previewHotelSnapshot\(scope\):null/);
 assert.match(worker,/if\(!await this\.reserve\(\)\)return null/);
});
