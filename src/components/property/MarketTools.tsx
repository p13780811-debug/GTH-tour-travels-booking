"use client"
import {REGISTRY_LOCALITY_CHIPS} from "@/lib/real-estate/registry-search"
import Link from "next/link"

export function ProjectTools({title, location, reference}: {title:string; location?:string|null; reference?:string|null}) {
  function download() {
    const text = [title,location,reference,window.location.origin + window.location.pathname,
      "", "Budget range:", "Preferred configuration:", "Move-in date:", "Commute to:",
      "", "Ask for current inventory, itemised costs, registration documents and a visit date."].filter(v=>v!=null).join("\n")
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}))
    link.download = "GTH-property-brief.txt"
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <nav aria-label="Buyer resources" className="my-4 flex flex-wrap items-center gap-3 text-sm">
    <button type="button" className="gth-btn" onClick={download}>Download search brief</button>
    <Link className="underline" href="/real-estate/tools#buyer-planning-studio">EMI · Rent vs buy · Prepayment</Link>
    <Link className="underline" href="/transfers">Plan a site transfer</Link>
    <Link className="underline" href="/travel">Travel options</Link>
  </nav>
}

type Filters = Record<string,string>
export function MarketBar({search, choose, refine, filters, checked, toggle, registry, embedded=false}:{
  search:string; choose:(term:string)=>void; refine:(f:Filters)=>void; filters:Filters
  checked?:boolean; toggle?:()=>void; registry?:boolean; embedded?:boolean
}) {
  const field="min-h-11 max-w-full shrink-0 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--text)]"
  const budget = filters.currency==="INR" ? [filters.minPrice,filters.maxPrice].join("-") : "-"
  return <div role="group" aria-label="Quick property filters" className={`flex min-w-0 max-w-full flex-wrap items-center gap-2 ${embedded ? "" : "gth-glass my-3 rounded-2xl p-2"}`}>
    {REGISTRY_LOCALITY_CHIPS.map(city=>
      <button type="button" key={city} aria-pressed={search===city}
        className={field+" whitespace-nowrap aria-pressed:[background:var(--btn-bg)] aria-pressed:text-[var(--btn-text)]"}
        onClick={()=>choose(city)}>{city}</button>)}
    {search && <button type="button" className={field} onClick={()=>choose("")}>Clear location</button>}
    <Link href="/real-estate/worldwide" className="inline-flex min-h-11 shrink-0 items-center px-3 text-sm underline">Global</Link>
    {registry && <button type="button" aria-pressed={checked}
      className={field+" whitespace-nowrap aria-pressed:[background:var(--btn-bg)] aria-pressed:text-[var(--btn-text)]"}
      onClick={toggle}>RERA checked only</button>}
    {!registry && <>
    <select className={field} aria-label="Offer budget in INR" value={["-5000000","5000000-10000000","10000000-20000000","20000000-","-"].includes(budget)?budget:"custom"} onChange={event=>{
      const [minPrice,maxPrice]=event.target.value.split("-")
      refine({minPrice,maxPrice,currency:"INR"})
    }}>
      <option disabled value="custom">Custom budget</option><option value="-">Offer budget</option><option value="-5000000">Up to ₹50 lakh</option>
      <option value="5000000-10000000">₹50 lakh – ₹1 crore</option><option value="10000000-20000000">₹1 – 2 crore</option>
      <option value="20000000-">₹2 crore and up</option>
    </select>
    <select aria-label="Offer possession" className={field} value={filters.possession||""} onChange={e=>refine({possession:e.target.value})}>
      <option value="">Possession</option><option value="ready_to_move">Ready to move</option>
      <option value="under_construction">Under construction</option><option value="off_plan">Off plan</option>
    </select>
    <select aria-label="Offer property type" className={field} value={filters.type||""} onChange={e=>refine({type:e.target.value})}>
      <option value="">Property type</option>{["Apartment","Villa","Penthouse","Commercial","Plot"].map(type=><option key={type}>{type}</option>)}
    </select>
    </>}
  </div>
}

export function Skyline(){
  return <svg aria-hidden="true" viewBox="0 0 320 96" className="w-full text-[var(--text)] opacity-50" fill="none" stroke="currentColor">
    <path d="M0 94h320M10 94V60h40v34M40 60V32l27-8v70M67 24l15 10v60M88 94V51h45v43M120 51V16l32-13v91M152 3l21 14v77M180 94V40h32v54M216 94V23h39v71M225 23V14h20v9M263 94V55h45v39"/>
    {[0,1,2,3,4,5].map(i=><path key={i} transform={`translate(0 ${i*8})`} d="M46 40l14-4M126 28l20-8M159 21v4M224 35h23M188 48h16"/>)}
  </svg>
}
