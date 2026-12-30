import {cache} from "react"
import {notFound} from "next/navigation"
import type {Metadata} from "next"
import {readRegistryDetail} from "@/lib/real-estate/registry-reader"
import {isPublicLaunch,siteUrl} from "@/lib/seo/site"

type Props={params:Promise<{slug:string}>}
const canonicalUrl=(slug:string)=>siteUrl("/real-estate/registry/"+encodeURIComponent(slug))
const record=cache(async(slug:string)=>{
 const row=await readRegistryDetail(slug)
 if(!row)notFound()
 return row
})
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const row=await record((await params).slug)
 const title=row.title.slice(0,42)+" | MahaRERA "+row.rera_id
 const description="Find recorded project dates and developer information. Check current status on the official MahaRERA portal."
 return {title,description,alternates:{canonical:canonicalUrl(row.slug)},
  robots:{index:isPublicLaunch(),follow:isPublicLaunch()},openGraph:{title,description},twitter:{title,description}}
}
export default async function RegistryDetail({params}:Props){
 const row=await record((await params).slug)
 const facts=[["Developer",row.developer||row.builder_name],["City",row.city],["District",row.district],
  ["Registration date",row.registration_date],["Recorded completion date",row.completion_date]]
 const graph={"@context":"https://schema.org","@type":"WebPage",name:row.title,
  url:canonicalUrl(row.slug),identifier:row.rera_id,
  isPartOf:{"@type":"CollectionPage",url:siteUrl("/real-estate/registry")}}
 return <main className="gth-container mx-auto max-w-5xl px-4 py-10">
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(graph).replace(/</g,"\\u003c")}}/>
  <a href="/real-estate/registry" className="underline">Search MahaRERA records</a>
  <article className="gth-glass mt-6 rounded-3xl p-6 sm:p-10">
   <p className="gold-text font-semibold">Registry record · {row.rera_id}</p>
   <h1 className="mt-4 break-words text-3xl font-semibold text-[var(--text)]">{row.title}</h1>
   <dl className="mt-8 grid gap-5 sm:grid-cols-2">
    {facts.map(([label,value])=><div key={label} className="border-t border-[var(--border)] pt-3">
     <dt className="text-sm text-[var(--text-soft)]">{label}</dt><dd className="mt-1 break-words">{value||"Not recorded"}</dd>
    </div>)}
   </dl>
   <h2 className="mt-8 text-xl font-semibold">MahaRERA source and current status</h2>
   <p className="mt-3 leading-7">Independent research only. Recorded dates do not confirm possession or current status. Enter {row.rera_id} on the official portal to check extensions and orders.</p>
   <a className="gth-btn mt-5 inline-flex min-h-11 items-center" href="https://maharera.maharashtra.gov.in/projects-search-result" target="_blank" rel="noopener noreferrer">Open official MahaRERA search</a>
   {row.ingestion_source ? <p className="mt-3 max-w-3xl text-xs leading-6 text-[var(--text-soft)]">Snapshot credit · <a className="underline" href="https://askrera.com/data/maharera-registered-projects/">AskRera analysis of MahaRERA filings</a>, 17 Dec 2026 · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. GTH PRO selected fields, standardised locations and combined records by registration number. Earlier imports have separate sources and dates.</p> : <p className="mt-4 text-sm">Earlier record · Import source and date unavailable. Check the registration directly with MahaRERA.</p>}
  </article>
 </main>
}
