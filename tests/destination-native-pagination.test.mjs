import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const app=readFileSync(new URL("../src/app/destinations/page.tsx",import.meta.url),"utf8");
const audit=readFileSync(new URL("../scripts/task08-live-media.mjs",import.meta.url),"utf8");

test("directory's Next and Previous are native links with the original scoped URL builder",()=>{
 const nav=app.slice(app.indexOf('<nav aria-label="Destination pages"'));
 for(const sign of ["+","-"]){
   assert.ok(nav.includes('<a href={pageLink(search,page'+sign+'1,country,region,sort,view)}'));
   assert.ok(!nav.includes('<Link href={pageLink(search,page'+sign+'1,country,region,sort,view)}'));
 }
 assert.match(nav,/Next <ChevronRight/);
 assert.match(nav,/Previous<\/a>/);
});
test("browser acceptance requires document GET, distinct second page and first page restored by history and Previous",()=>{
 assert.match(audit,/res\.request\(\)\.isNavigationRequest\(\)/);
 assert.match(audit,/Page two must contain different city links/);
 assert.match(audit,/Browser Back must restore the first catalogue page/);
 assert.match(audit,/Previous must restore the identical first catalogue page/);
});