"use client"
import Link from "next/link"
import { useEffect, useRef } from "react"
import { ArrowRight, ArrowUpRight, Search } from "lucide-react"
import HeroMedia, { HeroPhotoCredits } from "./HeroMedia"
import styles from "./Explorer.module.css"

type Props = { query: string; onQuery: (value: string) => void; onSearch: (value: string) => void;
  loading: boolean; intent: string; onIntent: (value: string) => void;
  filters?: Record<string,string>; onRefine?: (values:Record<string,string>) => void; onFilters?: () => void;
  heroMediaUrls?:Readonly<Record<string,string|null>> }

export default function ExplorerHero({ query, onQuery, onSearch, loading, intent, onIntent, filters = {}, onRefine, onFilters,heroMediaUrls }: Props) {
  const purposeRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = purposeRow.current
    const active = row?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
    if (!row || !active) return
    const reveal = () => {
      const rowBounds = row.getBoundingClientRect()
      const activeBounds = active.getBoundingClientRect()
      if (activeBounds.left < rowBounds.left) row.scrollLeft += Math.floor(activeBounds.left - rowBounds.left)
      else if (activeBounds.right > rowBounds.right) row.scrollLeft += Math.ceil(activeBounds.right - rowBounds.right)
    }
    reveal()
    let mounted = true
    if (typeof document !== "undefined") void document.fonts?.ready.then(() => { if (mounted) reveal() })
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(reveal)
    observer?.observe(row)
    observer?.observe(active)
    return () => { mounted = false; observer?.disconnect() }
  }, [intent])
  return <>
    <section aria-labelledby="explorer-title" className="gth-glass mt-3 rounded-2xl border border-[var(--border)] px-3 py-3 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
        <div className="min-w-0">
          <p className="gold-text text-xs font-semibold">GTH PRO · Real Estate</p>
          <h1 id="explorer-title" className="mt-1 text-[clamp(1.45rem,4vw,2.75rem)] font-bold leading-tight tracking-tight">Your next property starts here.</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Explore listings and research registered projects.</p>
        </div>
        <Link href="/real-estate/post-property" aria-label="List your property for free" className="gth-btn inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs">
          List property for free<ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div ref={purposeRow} className="mt-3 flex min-w-0 flex-nowrap gap-1 overflow-x-auto border-t border-[var(--border)] pt-2 pb-1 [scrollbar-width:thin]" role="group" aria-label="Property search purpose">
        {[{label:"Buy",value:"buy"},{label:"Rent",value:"rent"},{label:"New Launches",value:"new_launch"},{label:"Commercial",value:"commercial"},{label:"Plots",value:"plots"},{label:"Registry Lookup",value:"registry"}].map(item =>
          <button type="button" key={item.value} aria-pressed={intent === item.value}
            className="min-h-11 shrink-0 whitespace-nowrap rounded-lg border border-transparent px-2.5 text-center text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--card)] hover:text-[var(--text)] aria-pressed:border-[var(--gold)] aria-pressed:bg-[var(--card)] aria-pressed:text-[var(--text)] sm:px-3"
            onClick={() => onIntent(item.value)}>{item.label}</button>)}
      </div>
    </section>
    <div className="relative mb-12"><HeroMedia mediaUrls={heroMediaUrls} />
    <form className="!absolute left-3 right-3 top-full z-20 flex min-w-0 -translate-y-1/2 items-center gap-2 rounded-xl border border-[var(--border)] !bg-[var(--bg)] p-2 text-[var(--text)] shadow-[var(--shadow)] sm:left-6 sm:right-6" role="search" onSubmit={event => { event.preventDefault(); onSearch(query.trim()) }}>
      <Search className="ml-1 shrink-0" size={20} aria-hidden="true" /><label className="min-w-0 flex-1"><span className="sr-only">Project name, location or registration reference</span><input type="search" maxLength={intent === "registry" ? 70 : 120} autoComplete="off" value={query} onChange={event => onQuery(event.target.value)} className="min-h-11 w-full min-w-0 !border-0 !bg-transparent text-base !text-[var(--text)] !shadow-none placeholder:!text-[var(--text-muted)]" placeholder={intent === "registry" ? "Project, locality or RERA number" : "City, locality or project"} /></label>
      <button className={`gth-btn gth-btn-gold ${styles.button}`} disabled={loading}><span className="sr-only sm:not-sr-only">{loading ? "Searching…" : "Explore properties"}</span><ArrowRight size={16} /></button>
    </form>
    </div>
    <HeroPhotoCredits mediaUrls={heroMediaUrls} />
    {intent !== "registry" && <div className="mt-3 flex flex-wrap items-end gap-2" aria-label="Quick property filters">
      <label className="text-xs">Bedrooms<select aria-label="Quick bedrooms" className="mt-1 block min-h-11 max-w-full" value={filters.bedrooms || ""} disabled={["commercial","plots"].includes(intent)} onChange={event => onRefine?.({bedrooms:event.target.value})}><option value="">Any BHK</option>{["1","2","3","4+"].map(value => <option key={value} value={value}>{value} BHK</option>)}</select></label>
      <label className="text-xs">Possession<select aria-label="Quick possession" className="mt-1 block min-h-11 max-w-full" value={filters.possession || ""} onChange={event => onRefine?.({possession:event.target.value})}><option value="">Any status</option><option value="ready_to_move">Ready to move</option><option value="under_construction">Under construction</option><option value="off_plan">Off plan</option></select></label>
      <button type="button" className="gth-badge min-h-11" onClick={onFilters}>Budget & all filters</button>
    </div>}
  </>
}
