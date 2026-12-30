import assert from "node:assert/strict"
import * as jsx from "react/jsx-runtime"
import {renderToStaticMarkup} from "react-dom/server"
import {loadTenderTs as load} from "./tender-upgrade-loader.mjs"

const broker=load("src/lib/real-estate/broker-catalog.ts")
const source=load("src/lib/real-estate/registry-source.ts")
export const samples=["sample-project-one","sample-project-two"]
export async function render(rows){
 const db={from(name){assert.equal(name,"properties");return this},
  select(fields){assert.match(fields,/property_inventory!inner/);return this},
  in(field,slugs){assert.equal(field,"slug");assert.deepEqual([...slugs],samples);return this},
  eq(field,value){assert.equal(field,"property_inventory.status");assert.equal(value,"published");return this},
  abortSignal(){return rows?{data:rows,error:null}:{data:null,error:{code:"57014"}}}}
 const listings=load("src/lib/real-estate/published-listings.ts",{"server-only":{},
  "@/lib/supabase/public-client":{createAnonymousPublicClient:()=>db},
  "@/lib/real-estate/registry-source":source})
 const page=load("src/app/real-estate/mini-catalog/page.tsx",{"react/jsx-runtime":jsx,
  "next/link":{default:"a"},"@/lib/real-estate/broker-catalog":broker,
  "@/lib/real-estate/published-listings":listings})
 return renderToStaticMarkup(await page.default({searchParams:Promise.resolve({
  projects:samples.join(","),broker:"Example Agency",phone:"9876543210"})}))
}
