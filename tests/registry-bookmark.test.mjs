import {test} from "node:test"
import assert from "node:assert/strict"
import {loadTenderTs as load} from "./helpers/tender-upgrade-loader.mjs"
import * as jsx from "react/jsx-runtime"
import {renderToStaticMarkup} from "react-dom/server"

const slug="example-project", path="/real-estate/registry/"+slug
const props={params:Promise.resolve({slug})}
const common={
 react:{cache:f=>f},"react/jsx-runtime":jsx,
 "next/navigation":{redirect:target=>{throw Error("redirect "+target)},notFound:()=>{throw Error("404")}},
 "@/lib/seo/site":{siteUrl:p=>"https://www.gthproglobal.com"+p,isPublicLaunch:()=>true}
}
function bookmark(db,read){
 return load("src/app/real-estate/[slug]/page.tsx",{
  ...common,"@/lib/real-estate/registry-d1":db,
  "@/lib/real-estate/registry-source":load("src/lib/real-estate/registry-source.ts"),
  "@/lib/real-estate/property-seo":{validPropertySlug:s=>s===slug},
  "@/lib/real-estate/public-property-page":{readPublicProjectForPage:read},
  "@/lib/router/deepLinkFactory":{},"@/lib/intelligence/infraPulse":{},
  "@/lib/real-estate/listing-schema":{},"@/lib/real-estate/approved-media":{},
  "@/lib/property-media/published-media":{},"@/lib/supabase":{},
  "@/components/real-estate/RecentlyViewed":{},"@/components/real-estate/PropertyDetailClient":{},
  "@/lib/seo/detail-route-seo":{}
 }).generateMetadata(props)
}
test("migrated bookmark redirects without touching marketplace",async()=>{
 let reads=0
 await assert.rejects(bookmark({registryDatabase:()=>({}),recordsBySlug:async()=>[{slug}]},
  async()=>{reads++}),{message:"redirect "+path})
 assert.equal(reads,0)
})
test("disabled binding and D1 miss preserve legacy redirects",async()=>{
 for(const db of [null,{}]){
  await assert.rejects(bookmark({registryDatabase:()=>db,recordsBySlug:async()=>[]},
   async()=>({source_type:"rera"})),{message:"redirect "+path})
 }
})
test("outages never turn into false 404s",async()=>{
 const db={registryDatabase:()=>{throw Error("unavailable")}}
 await assert.rejects(bookmark(db,async()=>null),/temporarily unavailable/)
 await assert.rejects(bookmark(db,async()=>({source_type:"registry"})),{message:"redirect "+path})
 await assert.rejects(bookmark({registryDatabase:()=>null},async()=>null),/404/)
})
test("research schema matches canonical and escapes untrusted titles",async()=>{
 const row={title:"Example </script><script>1",slug,rera_id:"P00000000001",ingestion_source:"maharera"}
 const page=load("src/app/real-estate/registry/[slug]/page.tsx",{
  ...common,"@/lib/real-estate/registry-reader":{readRegistryDetail:async()=>row}
 })
 const html=renderToStaticMarkup(await page.default(props))
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
 assert.equal(graph.name,row.title)
 assert.equal(graph.url,(await page.generateMetadata(props)).alternates.canonical)
 assert.equal(new URL(graph.url).pathname,path)
 assert.equal(graph["@type"],"WebPage")
 assert.match(html,/CC BY 4.0/)
 assert.match(html,/Open official MahaRERA search/)
 assert.doesNotMatch(html,/claim-project|post-property|site visit|<script>/i)
})
