import test from "node:test"
import assert from "node:assert/strict"
import {render,samples} from "./helpers/listing-catalog-fixture.mjs"

test("two published independent listings retain both links and the shared contact",async()=>{
 const html=await render(samples.map(slug=>({slug,source_type:"manual"})))
 assert.match(html,/Example Agency/)
 assert.match(html,/tel:9876543210/)
 assert.equal(html.split("View source-backed details").length,3)
 for(const slug of samples)assert.ok(html.includes('/real-estate/'+slug))
})
test("mixed catalogues, missing rows and outages withhold the shared contact",async()=>{
 for(const rows of [null,[],[{slug:samples[0],source_type:"manual"},{slug:samples[1],source_type:"registry"}]]){
  const html=await render(rows)
  assert.doesNotMatch(html,/Example Agency|9876543210|sample-project-two/)
 }
})
