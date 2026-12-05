import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DestinationUnavailableError,readDestinationOutcome} from "../src/app/destinations/[slug]/destination-availability.ts";
import {resolveDestinationRow} from "../src/lib/destinations/country.ts";
const editorial={slug:"london",country:"United Kingdom"};
test("timeout, network or schema-cache failure cannot become a missing scoped city",async()=>{
 for(const message of ["57014 statement timeout","PGRST002 schema cache unavailable","connection timeout"]){
  await assert.rejects(readDestinationOutcome(async()=>{throw Error(message)},"United Kingdom",editorial),DestinationUnavailableError);
  await assert.rejects(readDestinationOutcome(async()=>{throw Error(message)},"",null),DestinationUnavailableError);
 }
});
test("existing bare editorial fallback remains available without guessing a scoped identity",async()=>{
 assert.deepEqual(await readDestinationOutcome(async()=>{throw Error("upstream")},"",editorial),{kind:"editorial",value:editorial});
});
test("successful missing and ambiguous identity outcomes remain explicit",async()=>{
 for(const value of [{status:"missing"},{status:"ambiguous"},{status:"found",row:{slug:"london-gb",country:"United Kingdom",country_code:"GB"}}]){
  assert.deepEqual(await readDestinationOutcome(async()=>value,"United Kingdom",null),{kind:"source",value});
 }
});
test("failure of exact country lookup must not trigger suffix guessing",async()=>{
 let calls=0;
 await assert.rejects(readDestinationOutcome(()=>resolveDestinationRow("london","United Kingdom",async()=>{calls++;throw Error("unavailable")}),"United Kingdom",null),DestinationUnavailableError);
 assert.equal(calls,1);
});
test("both metadata and route share the same non-404 error path; no false negative catch",()=>{
 const page=readFileSync(new URL("../src/app/destinations/[slug]/page.tsx",import.meta.url),"utf8");
 const boundary=readFileSync(new URL("../src/app/destinations/[slug]/error.tsx",import.meta.url),"utf8");
 assert.match(page,/await readDestinationOutcome\(\(\)=>readDestination\(slug, countryFilter\),countryFilter,editorial\)/);
 assert.doesNotMatch(page,/catch\s*\{\s*return countryFilter\?null:editorial/);
 assert.match(page,/if \(!destination\) notFound\(\)/);
 assert.match(page,/const place = await getDestination\(slug,countryFilter\)/);
 assert.match(page,/const destination = await getDestination\(slug,countryFilter\)/);
 assert.match(boundary,/Destination temporarily unavailable/);
 assert.doesNotMatch(boundary,/error\.message|error\.stack|service_role/);
});
