"use client"

import {Skyline} from "@/components/property/MarketTools"
import Image from "next/image"
import InfraPulsePanel from "@/components/intelligence/InfraPulsePanel"
import type {InvestorCurrency} from "@/lib/real-estate/investor-currency"
import type {InfraPulse} from "@/lib/intelligence/contracts"
import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { ArrowUpRight, Building2 } from "lucide-react"
import SavePropertyButton from "./SavePropertyButton"

type Record = {completion_date?:string;last_verified_at?:string;official_source_url?:string;id?:number;infraPulse?:InfraPulse;slug:string;title:string;rera_id:string;developer:string|null;city:string|null}

function hasCheck(project:Record){
  const source=project.official_source_url
  const date=Date.parse(project.last_verified_at||"")
  return /^P(?:[0-9]{11}|[RMCP][0-9]{13})$/.test(project.rera_id) && source && /^https:\/\/(?:www\.)?maharera\.maharashtra\.gov\.in\//i.test(source) && source.toUpperCase().split(/[/?&=#]/).includes(project.rera_id) && date>0 && date<=Date.now()
}

function RecordCover({photo,title}:{photo?:{url?:string|null;attribution:string|null};title:string}){
  const [failed,setFailed]=useState(false)
  if(!photo?.url || failed) return <Skyline/>
  return <figure className="my-2">
    <div className="relative aspect-video overflow-hidden rounded-xl">
      <Image src={photo.url} unoptimized fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" alt={title} onError={()=>setFailed(true)}/>
    </div>
    {photo.attribution && <figcaption className="text-xs">{photo.attribution}</figcaption>}
  </figure>
}

/** Never represent registration as an available offer. */
export default function RegistryDiscovery({query:applied = "", photos=[],attempt = 0,checkedOnly=false,currency="INR",locality,primaryAction,featured}:{query?:string;photos?:{id:number;url?:string|null;attribution:string|null}[];attempt?:number;checkedOnly?:boolean;currency?:InvestorCurrency;locality?:string;primaryAction?:ReactNode;featured?:ReactNode}) {
  const [selected,setSelected]=useState<Record[]>([])
  const [retry,setRetry] = useState(0)
  const [items,setItems] = useState<Record[]>([])
  const [state,setState] = useState<"loading"|"ready"|"error">("loading")
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(),18_000)
    setState("loading"); setItems([])
    fetch(`/api/real-estate/registry-preview?q=${encodeURIComponent(applied)}`,{signal:controller.signal,cache:"no-store"})
      .then(async response => { const result = await response.json(); if (!response.ok || !Array.isArray(result.items)) throw Error(); if (active && !controller.signal.aborted) {setItems(result.items);setState("ready")} })
      .catch(() => { if (active) setState("error") })
      .finally(() => clearTimeout(timeout))
    return () => {active=false;clearTimeout(timeout);controller.abort()}
  },[applied,attempt,retry])
  const results=checkedOnly?items.filter(hasCheck):items
  const href = `/real-estate/registry${applied ? `?q=${encodeURIComponent(applied)}` : ""}`
  return <section id="registry-discovery" aria-labelledby="registry-discovery-title" className="mt-3 scroll-mt-24">
    <header className="flex flex-wrap items-start justify-between gap-x-5 gap-y-2">
      <div className="min-w-0">
        <p className="gold-text text-xs font-semibold">PROJECT RESEARCH</p>
        <h2 id="registry-discovery-title" className="mt-1 text-xl font-semibold sm:text-2xl">{locality ? `Registered projects in ${locality}` : "Explore registered projects"}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">MahaRERA records are not confirmation of availability, pricing or GTH verification.</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {primaryAction}
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm underline">Full directory<ArrowUpRight size={14}/></Link>
      </div>
    </header>
    {featured}
    <div aria-live="polite" aria-busy={state==="loading"}>
      {state==="loading" && <p role="status" className="gth-glass mt-3 rounded-xl p-5 text-sm">Loading registered projects…</p>}
      {state==="error" && <div role="status" className="gth-glass mt-3 rounded-xl p-5"><h3 className="font-semibold">Registry connection is temporarily unavailable</h3><p className="mt-2 text-sm">Project records could not be retrieved. You can retry or open the directory.</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" className="gth-btn" onClick={()=>setRetry(value=>value+1)}>Retry registry</button><Link href={href} className="gth-btn">Open registry directory</Link></div></div>}
      {checkedOnly && state==="ready" && <p role="status" className="my-3 text-sm">{results.length} of {items.length} preview records have an official source and dated check. Open the directory for more projects.</p>}
      {state==="ready" && items.length===0 && <div className="gth-glass mt-3 rounded-xl p-5 text-sm">No registered projects matched this search. Try another locality or use the directory filters. <Link href="/real-estate/post-property#global-registry-onboarding" className="mt-3 inline-flex min-h-11 items-center underline">Add a missing project anywhere in India or worldwide</Link></div>}
      {state==="ready" && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{results.map(project=><article key={project.slug} className="gth-glass min-w-0 rounded-xl p-4"><div className="flex items-start justify-between gap-2"><span className="gth-badge inline-flex items-center gap-1 text-xs"><Building2 size={13}/>Registry record</span><SavePropertyButton slug={project.slug} title={project.title} className="inline-flex min-h-11 min-w-11 items-center justify-center"/></div><RecordCover title={project.title} photo={photos.find(row=>row.id===Number(project.id))}/>
      {hasCheck(project) ? <a href={project.official_source_url} target="_blank" rel="noopener noreferrer" className="text-xs underline">MahaRERA · Checked {project.last_verified_at?.slice(0,10)}</a> : <a href="https://maharera.maharashtra.gov.in/projects-search-result" target="_blank" rel="noopener noreferrer" className="text-xs underline">Open official MahaRERA search</a>}
      <h3 className="mt-2 break-words font-semibold"><Link href={`/real-estate/${encodeURIComponent(project.slug)}`}>{project.title}</Link></h3><dl className="mt-3 space-y-2 text-sm"><div><dt className="text-xs opacity-70">Location</dt><dd>{project.city || "Not recorded"}</dd></div><div><dt className="text-xs opacity-70">Promoter</dt><dd className="break-words">{project.developer || "Not recorded"}</dd></div><div><dt className="text-xs opacity-70">RERA reference</dt><dd>{project.rera_id}</dd></div>{project.completion_date && <div><dt className="text-xs opacity-70">Recorded completion date</dt><dd>{project.completion_date.slice(0,10)}</dd></div>}</dl>
      <label className="mt-3 flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={selected.some(row=>row.slug===project.slug)}
          disabled={selected.length>=3 && !selected.some(row=>row.slug===project.slug)}
          onChange={()=>setSelected(rows=>rows.some(row=>row.slug===project.slug)?rows.filter(row=>row.slug!==project.slug):[...rows,project].slice(0,3))}/>
        Compare project
      </label>

      <InfraPulsePanel propertyId={Number(project.id)} pulse={project.infraPulse} currency={currency} compact/><Link href={`/real-estate/${encodeURIComponent(project.slug)}`} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm underline">Research project<ArrowUpRight size={14}/></Link>{/^P[0-9]{11}$/.test(project.rera_id) ? <Link href={`/real-estate/claim-project?rera=${encodeURIComponent(project.rera_id)}`} className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-[var(--text-soft)] underline underline-offset-2">Owner or developer? Claim and submit original photos</Link> : <Link className="mt-2 inline-flex min-h-11 items-center text-xs underline" href="/real-estate/post-property">Submit a listing and photos for review</Link>}</article>)}</div>}
    </div>
    {selected.length>0 && <aside aria-label="Registry shortlist" className="sticky bottom-20 z-10 my-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <strong>Compare {selected.length} of 3</strong>
        {selected.length>1 && <Link className="gth-btn" href={"/real-estate/registry/compare?projects="+encodeURIComponent(selected.map(row=>row.slug).join(","))}>Full comparison</Link>}
        <button className="min-h-11 underline" type="button" onClick={()=>setSelected([])}>Clear</button>
      </div>
      <div className="flex gap-3 overflow-x-auto">
        {selected.map(row=><div key={row.slug} className="min-w-36 flex-1 border-t border-[var(--border)] pt-2 text-xs">
          <button type="button" aria-label={`Remove ${row.title}`} className="float-right min-h-10 min-w-10" onClick={()=>setSelected(rows=>rows.filter(item=>item.slug!==row.slug))}>×</button>
          <strong className="line-clamp-2">{row.title}</strong>
          <p>{row.city} · {row.rera_id}</p>
          {row.completion_date && <p>Recorded completion {row.completion_date.slice(0,10)}</p>}
        </div>)}
      </div>
    </aside>}
    <Link href={href} className="gth-btn mt-2 inline-flex min-h-11 items-center">Search, filter & compare registry projects<ArrowUpRight size={14}/></Link>
    <aside aria-labelledby="registry-owner-invitation" className="gth-glass mt-5 rounded-2xl border border-[var(--border)] p-5 sm:p-6">
      <h3 id="registry-owner-invitation" className="text-lg font-semibold">Are you the registered builder, owner or authorized agent?</h3>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-[var(--text-soft)]">
        Claim your exact MahaRERA project and securely submit original project photographs with permission evidence for independent review.
        Verified registration does not establish photo rights, listed units or current availability. No photo is published automatically.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href="/real-estate/claim-project" className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold">Claim an existing project</Link>
        <Link href="/real-estate/post-property" className="gth-btn inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold">Submit genuine sale or rental inventory</Link>
      </div>
    </aside>
  </section>
}
