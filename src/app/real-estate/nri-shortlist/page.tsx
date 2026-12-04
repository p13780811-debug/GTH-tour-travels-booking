import type {Metadata} from "next";
import Link from "next/link";
import {Suspense} from "react";
import NriTotalCost from "@/components/real-estate/NriTotalCost";
import {readRegistryRecords} from "@/lib/real-estate/registry-reader";
import {isPublicLaunch,siteUrl} from "@/lib/seo/site";
import RegistryTable from "../registry/RegistryTable";

const path = "/real-estate/nri-shortlist";
const official = "https://maharera.maharashtra.gov.in/";
export const metadata: Metadata = {title:"Thane & Palava NRI Property Shortlist | GTH PRO",description:"Review source-backed MahaRERA records, compare registered projects and estimate acquisition costs for Thane and Palava.",alternates:{canonical:siteUrl(path)},robots:{index:isPublicLaunch(),follow:isPublicLaunch()}};
type Market = "thane" | "palava";
const labels = {thane:"Thane district",palava:"Palava"} as const;
const href = (market: Market, page = 1) => path + "?" + new URLSearchParams({market,...(page > 1 ? {page:String(page)} : {})}) + "#market-records";
async function ShortlistRecords({market,page}:{market:Market;page:number}) {
  const {rows,error,hasNext} = await readRegistryRecords({q:market === "palava" ? "Palava" : "",district:"Thane",developer:"",year:"",sort:"name",page});
  return <div className="mt-4">{error ? <p role="alert" className="gth-glass rounded-xl p-4">Registry unavailable right now. No sale listings were substituted. <a href={href(market,page)} className="underline">Retry</a> or <a href={official} className="underline">check official MahaRERA</a>.</p> : <RegistryTable rows={rows} caption={labels[market] + " source-backed project records"}/>}
    {!error && (page > 1 || hasNext) && <nav className="mt-4 flex flex-wrap items-center gap-4" aria-label="Shortlist results pages">{page > 1 && <Link className="gth-btn" href={href(market,page - 1)}>Previous</Link>}<span>Page {page}</span>{hasNext && page < 1000 && <Link className="gth-btn" href={href(market,page + 1)}>Next</Link>}</nav>}
  </div>;
}
export default async function NriShortlist({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const query = await searchParams;
  const market: Market = query.market === "thane" ? "thane" : "palava";
  const page = typeof query.page === "string" && /^[1-9]\d{0,3}$/.test(query.page) && Number(query.page) <= 1000 ? Number(query.page) : 1;
  const enquiry = "/enquire?" + new URLSearchParams({topic:"property_research",country:"IN",city:market === "palava" ? "Palava" : "Thane"});
  return <main className="gth-container mx-auto max-w-7xl px-4 py-10 text-[var(--text)]">
    <Link href="/real-estate" className="min-h-11 inline-flex items-center underline">Back to Real Estate</Link>
    <h1 className="text-3xl font-bold">Thane–Palava NRI property shortlist</h1>
    <p className="mt-3 max-w-3xl text-sm leading-7">Research the source before requesting a quotation. Registry records do not establish current prices, availability, possession or investment returns. A Palava result is a recorded keyword match, not proof of its precise address. Confirm exact location and status on MahaRERA.</p>
    <div className="mt-4 flex flex-wrap gap-3"><a className="gth-btn inline-flex min-h-11 items-center" href={official}>Official MahaRERA portal</a><Link className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4" href={enquiry}>Send a private buyer enquiry</Link></div>
    <NriTotalCost/>
    <section id="market-records" className="mt-6 scroll-mt-24" aria-labelledby="shortlist-records-title"><h2 id="shortlist-records-title" className="text-xl font-semibold">Research &amp; shortlist registered projects</h2>
      <nav className="mt-3 flex flex-wrap gap-3" aria-label="Choose property research area">{(Object.keys(labels) as Market[]).map(item => <Link key={item} href={href(item)} aria-current={item === market ? "page" : undefined} className="gth-btn inline-flex min-h-11 items-center aria-[current=page]:underline">{labels[item]}</Link>)}</nav>
      <Suspense key={market + page} fallback={<p role="status" className="mt-4">Loading source-backed project records…</p>}><ShortlistRecords market={market} page={page}/></Suspense>
    </section>
  </main>;
}
