"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import type { User } from "@supabase/supabase-js"
import { ArrowUpRight, Check, Compass, GitCompareArrows, Heart, Info, LayoutGrid, LockKeyhole, Map, SlidersHorizontal, Sparkles, X } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { clearPropertyCache } from "@/lib/real-estate/propertyService"
import RegionSearch from "@/components/real-estate/RegionSearch"
import HiddenProperties from "@/components/real-estate/HiddenProperties"
import {HIDDEN_PROPERTIES_KEY,normalizeHidden,type HiddenProperty} from "@/lib/real-estate/discovery-quality"
import DiscoveryFilters from "@/components/real-estate/DiscoveryFilters"
import SavedSearches from "@/components/real-estate/SavedSearches"
import ExplorerHero from "@/components/real-estate/ExplorerHero"
import ExplorerCard from "@/components/real-estate/ExplorerCard"
import ExplorerDialog, { type ExplorerDialogState } from "@/components/real-estate/ExplorerDialog"
import { compareSelection, type ExplorerProperty } from "@/lib/real-estate/explorer"
import { normalizeSaved, SAVED_KEY } from "@/lib/real-estate/saved"
import GlobalMarkets from "@/components/real-estate/GlobalMarkets"
import NriInvestorDesk from "@/components/real-estate/NriInvestorDesk"
import type {InvestorCurrency} from "@/lib/real-estate/investor-currency"
import PartnerHandshake from "@/components/property/PartnerHandshake"
import HomeLoanCalculator from "@/components/property/HomeLoanCalculator"
import AreaConverter from "@/components/real-estate/AreaConverter"
import { isPropertyVisualCard } from "@/app/real-estate/registry/explorer-presentation"
import TrustStandard from "@/components/real-estate/TrustStandard"
import { parseRegistryFilters } from "@/lib/real-estate/registry-search"
import CampaignPromotions from "@/components/real-estate/CampaignPromotions"
import EcosystemPromotions from "@/components/real-estate/EcosystemPromotions"
import RegistryDiscovery from "@/components/real-estate/RegistryDiscovery"
import {RegistryPhotoProjectsView,useRegistryPhotoProjects} from "@/components/real-estate/RegistryPhotoProjects"
import {createMediaResolverSession} from "@/lib/media/mediaFactory"
import {PROPERTY_HERO_SCENES} from "@/lib/media/mediaRegistry"
import {approvedMedia} from "@/lib/real-estate/approved-media"
import {projectPhoto,publishedMediaUrl} from "@/lib/property-media/published-media"
import BottomNav from "@/components/mobile/BottomNav"
import styles from "@/components/real-estate/Explorer.module.css"

const MapWrapper = dynamic(() => import("@/components/MapWrapper"), { ssr: false, loading: () => <p role="status">Loading map…</p> })

export default function RealEstatePage() {
    const registryProjects=useRegistryPhotoProjects()
    const [hiddenHomes,setHiddenHomes] = useState<HiddenProperty[]>([])
    const syncHidden = useCallback(()=>{try{setHiddenHomes(normalizeHidden(JSON.parse(localStorage.getItem(HIDDEN_PROPERTIES_KEY)||"[]")))}catch{setHiddenHomes([])}},[])
    const [discovery, setDiscovery] = useState<"offers" | "registry">("registry")
    const [registryDraft,setRegistryDraft] = useState("")
    const [registryQuery,setRegistryQuery] = useState("")
    const [registryAttempt,setRegistryAttempt] = useState(0)
    const [registryValidation,setRegistryValidation] = useState("")
    const [user, setUser] = useState<User | null>(null)
    const [investorCurrency,setInvestorCurrency] = useState<InvestorCurrency>("INR")
    const [properties, setProperties] = useState<ExplorerProperty[]>([])
    const [activeFilters, setActiveFilters] = useState<[string, string][]>([])
    const [query, setQuery] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [hasNext, setHasNext] = useState(false)
    const [view, setView] = useState<"list" | "map">("list")
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [compared, setCompared] = useState<ExplorerProperty[]>([])
    const [savedCount, setSavedCount] = useState(0)
    const [dialog, setDialog] = useState<ExplorerDialogState | null>(null)
    const sidebar = useRef<HTMLElement>(null)
    const filterToggle = useRef<HTMLButtonElement>(null)
    const closeFilter = useRef<HTMLButtonElement>(null)
    const touchStartY = useRef<number | null>(null)
    const request = useRef(0)
    const activeDiscovery = useRef(discovery)
    useEffect(() => {activeDiscovery.current = discovery},[discovery])

    const load = useCallback(async (requestedPage?: number) => {
        const current = ++request.current
        const url = new URL(window.location.href)
        const storedPage = Number(url.searchParams.get("page"))
        const nextPage = requestedPage ?? (Number.isInteger(storedPage) && storedPage > 0 && storedPage <= 10000 ? storedPage : 1)
        const params = url.searchParams
        setActiveFilters([...params.entries()].filter(([key,value]) => ["query","country","city","type","listing","bedrooms","currency","minPrice","maxPrice","sort","possession","region","minArea","maxArea","areaBasis","minBathrooms","sellerRole","publishedWithin","verifiedOnly","withTour"].includes(key) && Boolean(value)))
        setLoading(true)
        setError("")
        setQuery((params.get("query") || "").slice(0, 120))
        try {
            const search = new URLSearchParams(params)
            search.set("page", String(nextPage))
            const response = await fetch(`/api/real-estate/search?${search}`, {signal: AbortSignal.timeout(12000), cache:"no-store"})
            const result = await response.json()
            if (!response.ok || !Array.isArray(result.items)) throw new Error("Search unavailable")
            if (current !== request.current) return
            setProperties(result.items.filter(isPropertyVisualCard))
            setHasNext(result.hasNext === true)
            setPage(nextPage)
            if (nextPage > 1) url.searchParams.set("page", String(nextPage))
            else url.searchParams.delete("page")
            window.history.replaceState(null, "", url)
        } catch {
            if (current === request.current) { setProperties([]); setHasNext(false); setError("Listings could not be loaded. Please retry.") }
        } finally { if (current === request.current) setLoading(false) }
    }, [])

    useEffect(() => {
        let active = true
        const hasOfferFilters = ["listing","query","city","country","type","bedrooms","currency","minPrice","maxPrice","sort","possession","region","minArea","maxArea","areaBasis","minBathrooms","sellerRole","publishedWithin","verifiedOnly","withTour","page"].some(key => new URLSearchParams(window.location.search).has(key))
        if (hasOfferFilters) {setDiscovery("offers");load()} else setLoading(false)
        supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user) }).catch(() => { /* Public discovery stays available without a session. */ })
        const { data: auth } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
        const onHistory = () => { setDiscovery("offers"); setFiltersOpen(false); load() }
        window.addEventListener("popstate", onHistory)
        window.addEventListener("gth-search-load", onHistory)
        const refreshInventory = () => { if(activeDiscovery.current === "offers") {clearPropertyCache();load()} }
        const channel = supabase.channel("estate-inventory").on("postgres_changes", { event:"*", schema:"public", table:"properties" }, refreshInventory).on("postgres_changes", { event:"*", schema:"public", table:"property_inventory" }, refreshInventory).on("postgres_changes", { event:"*", schema:"public", table:"property_published_media" }, refreshInventory).subscribe()
        return () => { active = false; request.current += 1; auth.subscription.unsubscribe(); window.removeEventListener("popstate", onHistory); window.removeEventListener("gth-search-load", onHistory); supabase.removeChannel(channel) }
    }, [load])
    useEffect(()=>{syncHidden();window.addEventListener("gth-hidden",syncHidden);window.addEventListener("storage",syncHidden);return()=>{window.removeEventListener("gth-hidden",syncHidden);window.removeEventListener("storage",syncHidden)}},[syncHidden])

    useEffect(() => {
        const sync = () => { try { setSavedCount(normalizeSaved(JSON.parse(localStorage.getItem(SAVED_KEY) || "[]")).length) } catch { setSavedCount(0) } }
        sync(); window.addEventListener("gth-saved", sync); window.addEventListener("storage", sync)
        return () => { window.removeEventListener("gth-saved", sync); window.removeEventListener("storage", sync) }
    }, [])

    // Responsive Real Estate filters preserve the desktop sidebar and open an accessible mobile bottom sheet.
    useEffect(() => {
        if (!filtersOpen) return
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") { setFiltersOpen(false); filterToggle.current?.focus() }
            if (event.key === "Tab" && window.innerWidth <= 960 && sidebar.current) {
                const focusables = [...sidebar.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]')].filter(el => el.getClientRects().length > 0);
                if (!focusables.length) return;
                const first = focusables[0], last = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
            }
        }
        const onResize = () => { if (window.innerWidth > 960) setFiltersOpen(false) }
        if (window.innerWidth <= 960) {
            const oldOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            closeFilter.current?.focus();
            window.addEventListener("keydown", onKey);
            window.addEventListener("resize", onResize);
            return () => { document.body.style.overflow = oldOverflow; window.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize) }
        }
        window.addEventListener("keydown", onKey)
        window.addEventListener("resize", onResize)
        return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize) }
    }, [filtersOpen])

    const updateSearch = (term: string) => {
        if (discovery === "registry") {
            const parsed = parseRegistryFilters({q:term})
            if (!parsed.ok) {setRegistryValidation(parsed.error);return}
            setRegistryValidation("");setRegistryQuery(parsed.filters.q);setRegistryAttempt(value => value+1)
            return
        }
        const url = new URL(window.location.href)
        if (term.trim()) url.searchParams.set("query", term.trim().slice(0, 120))
        else url.searchParams.delete("query")
        url.searchParams.delete("page")
        window.history.replaceState(null, "", url)
        load(1)
        document.getElementById("listing-results")?.scrollIntoView({ block:"start" })
    }
    const applyIntent = (value: string) => {
        if (value === "registry") {setDiscovery("registry");setFiltersOpen(false);return}
        setDiscovery("offers")
        const url = new URL(window.location.href)
        url.searchParams.delete("page")
        url.searchParams.delete("type")
        if (["commercial","plots"].includes(value)) url.searchParams.delete("bedrooms")
        if (value) url.searchParams.set("listing", value)
        else url.searchParams.delete("listing")
        window.history.replaceState(null, "", url)
        window.dispatchEvent(new Event("gth-discovery-filters"))
        load(1)
    }
    const openFilters = () => {
        setDiscovery("offers")
        if (window.innerWidth <= 960) setFiltersOpen(previous => !previous)
        else requestAnimationFrame(() => sidebar.current?.querySelector<HTMLInputElement>("input")?.focus())
    }
    const refine = (values:Record<string,string>) => {
        setDiscovery("offers")
        const url = new URL(window.location.href)
        for (const [key,value] of Object.entries(values)) if (["bedrooms","possession"].includes(key)) {
            if (value) url.searchParams.set(key,value); else url.searchParams.delete(key)
        }
        url.searchParams.delete("page")
        window.history.replaceState(null,"",url)
        window.dispatchEvent(new Event("gth-discovery-filters")); load(1)
    }
    const removeFilter = (key: string) => {
        const url = new URL(window.location.href)
        url.searchParams.delete(key); url.searchParams.delete("page")
        window.history.replaceState(null, "", url)
        window.dispatchEvent(new Event("gth-discovery-filters")); load(1)
    }
    const reset = () => {
        const url = new URL(window.location.href)
        for (const key of ["query","page","country","city","type","listing","bedrooms","currency","minPrice","maxPrice","sort","possession","region","minArea","maxArea","areaBasis","minBathrooms","sellerRole","publishedWithin","verifiedOnly","withTour"]) url.searchParams.delete(key)
        window.history.replaceState(null, "", url)
        window.dispatchEvent(new Event("gth-discovery-filters"))
        load(1)
    }
    const changePage = (next:number) => { load(next); document.getElementById("listing-results")?.scrollIntoView({block:"start"}) }
    const visibleProperties = properties.filter(p=>!hiddenHomes.some(hidden=>hidden.slug===p.slug)).sort((a,b)=>Number(b.is_featured_gold===true && b.verified===true)-Number(a.is_featured_gold===true && a.verified===true))
    // All inputs are immutable for this render; never retain mutable claims across client renders.
    const mediaSession=createMediaResolverSession()
    const heroMedia=Object.fromEntries(PROPERTY_HERO_SCENES.map(scene=>[scene.id,mediaSession.claimExisting("estate:hero:"+scene.id,[scene.src])]))
    const listingMedia=Object.fromEntries(visibleProperties.map(property=>{const published=projectPhoto(property.publishedMedia||[]);const url=published?publishedMediaUrl(published.id):approvedMedia(property.slug,property.image)?.url;return [String(property.id),mediaSession.claimExisting("estate:listing:"+property.id,[url])] }))
    const registryMedia=Object.fromEntries(registryProjects.map(project=>[String(project.id),mediaSession.claimExisting("estate:registry:"+project.id,[publishedMediaUrl(project.mediaId)])]))
    const coordinates = visibleProperties.filter(property => typeof property.lat === "number" && typeof property.lng === "number" && Number.isFinite(property.lat) && Number.isFinite(property.lng) && Math.abs(property.lat) <= 90 && Math.abs(property.lng) <= 180)

    const showInfo = (kind: "ranking" | "verification", property?: ExplorerProperty) => setDialog({ kind, property })
    const sort = activeFilters.find(([key]) => key === "sort")?.[1] || "latest"
    const setSort = (value: string) => {
        const url = new URL(window.location.href)
        if (value === "latest") url.searchParams.delete("sort")
        else url.searchParams.set("sort", value)
        url.searchParams.delete("page"); window.history.replaceState(null, "", url)
        window.dispatchEvent(new Event("gth-discovery-filters")); load(1)
    }
    return <main className={`gth-container ${styles.page}`}>
        <div className="gth-glass mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><p className="text-sm">Send your buyer requirement for review. Registry records do not confirm sale availability.</p><Link href="/enquire?topic=property_research" className="gth-btn gth-btn-gold inline-flex min-h-11 items-center">Share buyer requirement</Link></div>
        <Link href="/real-estate/nri-shortlist" className="gth-btn-gold mb-2 inline-flex min-h-11 items-center rounded-xl px-4">Thane–Palava NRI shortlist &amp; cost estimate</Link>
        <NriInvestorDesk currency={investorCurrency} onCurrencyChange={setInvestorCurrency}/>
        <div id="property-search" className="scroll-mt-24"><ExplorerHero heroMediaUrls={heroMedia} query={discovery === "registry" ? registryDraft : query} onQuery={discovery === "registry" ? setRegistryDraft : setQuery} onSearch={updateSearch} loading={discovery === "offers" && loading} intent={discovery === "registry" ? "registry" : activeFilters.find(([key]) => key === "listing")?.[1] || "buy"} onIntent={applyIntent} onInfo={showInfo} filters={Object.fromEntries(activeFilters)} onRefine={refine} onFilters={openFilters} /></div>
        <nav className="scrollbar-hide mt-2 flex items-center gap-4 overflow-x-auto border-b pb-2 text-sm" aria-label="Property workspace"><button type="button" className="gth-badge min-h-11 shrink-0 aria-pressed:font-semibold aria-pressed:underline" aria-pressed={discovery === "registry"} onClick={() => {setDiscovery("registry");setFiltersOpen(false)}}>Registered projects</button><button type="button" className="gth-badge min-h-11 shrink-0 aria-pressed:font-semibold aria-pressed:underline" aria-pressed={discovery === "offers"} onClick={() => {setDiscovery("offers");load(1)}}>Sale & rental offers</button><Link className="inline-flex min-h-11 shrink-0 items-center gap-1" href="/real-estate/saved"><Heart size={14}/>Saved {savedCount}</Link><button className="inline-flex min-h-11 shrink-0 items-center gap-1" onClick={() => setDialog({kind:"compare",properties:compared})}><GitCompareArrows size={14}/>Compare {compared.length}</button><Link className="inline-flex min-h-11 shrink-0 items-center" href="/real-estate/markets">Micro-markets</Link><a className="inline-flex min-h-11 shrink-0 items-center" href="#buyer-tools">Buyer tools</a></nav>
        {discovery === "registry" && <>{registryValidation && <p role="alert" className="mt-3 text-sm">{registryValidation}</p>}<RegistryDiscovery query={registryQuery} attempt={registryAttempt} currency={investorCurrency}/></>}
        <div hidden={discovery !== "offers"}>
        <button ref={filterToggle} className={styles.filterToggle} onClick={openFilters} aria-controls="explorer-filter-panel" aria-expanded={filtersOpen}><SlidersHorizontal size={14} />{filtersOpen ? "Hide filters" : "Filters"}</button>
        <button type="button" aria-label="Close property filters" tabIndex={filtersOpen ? 0 : -1} className={styles.scrim} data-open={filtersOpen} onClick={() => { setFiltersOpen(false); filterToggle.current?.focus() }} />
        <div className={styles.workspace}>
            <aside ref={sidebar} id="explorer-filter-panel" className={styles.sidebar} data-open={filtersOpen} aria-labelledby="explorer-filter-title" role={filtersOpen ? "dialog" : undefined} aria-modal={filtersOpen ? true : undefined}>
                <button type="button" className={styles.sheetHandle} aria-label="Swipe down or tap to close filters" onTouchStart={event => { touchStartY.current = event.touches[0]?.clientY ?? null }} onTouchEnd={event => { const last = event.changedTouches[0]?.clientY; if (last != null && touchStartY.current != null && last - touchStartY.current > 65) { setFiltersOpen(false); filterToggle.current?.focus() } touchStartY.current = null }} onClick={() => { setFiltersOpen(false); filterToggle.current?.focus() }}><span /></button>
                <div className={styles.sidebarHeader}><h2 id="explorer-filter-title"><SlidersHorizontal size={15} />Refine your search</h2><button ref={closeFilter} className={`${styles.iconButton} ${styles.sidebarClose}`} onClick={() => { setFiltersOpen(false); filterToggle.current?.focus() }} aria-label="Close filters"><X size={18} /></button></div>
                <DiscoveryFilters expanded onApply={() => { clearPropertyCache(); load(1); setFiltersOpen(false) }} />
                <SavedSearches />
                <PartnerHandshake onOpen={() => setFiltersOpen(false)} />
                <p className={styles.sidebarNote}><LockKeyhole size={13} />Your shortlist and saved searches stay on this device.</p>
            </aside>
            <section id="listing-results" className={styles.results} aria-busy={loading}>
                <header className={styles.resultsHeader}><div><p className={styles.eyebrow}>PROPERTY DISCOVERY</p><h2>Properties with approved photographs</h2><p role="status">{loading ? "Finding reviewed property listings…" : error ? "Inventory temporarily unavailable" : `${properties.length} results on page ${page}`}</p></div>
                    <div className={styles.resultActions}><label><span className="sr-only">Sort properties</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="latest">Recently added</option><option value="ai">Smart Ranked</option><option value="price_low">Price: low to high</option><option value="price_high">Price: high to low</option></select></label><button className={styles.iconButton} aria-pressed={view === "list"} aria-label="Property grid" onClick={() => setView("list")}><LayoutGrid size={16} />{view === "list" && <Check size={12} aria-hidden="true" />}</button><button className={styles.iconButton} aria-pressed={view === "map"} aria-label="Map view" onClick={() => setView("map")}><Map size={16} />{view === "map" && <Check size={12} aria-hidden="true" />}</button></div>
                </header>
                <RegionSearch />
                <HiddenProperties items={hiddenHomes} onChanged={syncHidden} />
                {properties.length>0&&visibleProperties.length<properties.length&&<p role="status" className="my-4 text-sm">{visibleProperties.length} visible of {properties.length} returned homes on this page. Restore hidden homes above or continue to the next page.</p>}
                {activeFilters.length > 0 && <div className={styles.chips} aria-label="Active filters">{activeFilters.map(([key,value]) => <button className="inline-flex items-center gap-2" key={key} onClick={() => removeFilter(key)} aria-label={`Remove ${key} filter: ${value.slice(0,120)}`}>{key === "region" ? "Drawn map region" : `${key}: ${value.slice(0,120)}`}<X size={11} /></button>)}<button onClick={reset}>Clear all</button></div>}
                <details className="mb-3 text-xs"><summary>How property ranking works</summary><button className="mt-2 min-h-11" onClick={() => showInfo("ranking")}><Sparkles size={14}/>Inspect record coverage and ranking details<Info size={13}/></button></details>
                {loading && <div className={styles.grid} aria-hidden="true">{Array.from({length:6},(_,index) => <div key={index} className={styles.skeleton} />)}</div>}
                {error && <div className={styles.empty} role="alert"><h3>We could not load the inventory</h3><p>{error}</p><button className={`gth-btn gth-btn-gold ${styles.button}`} onClick={() => load(page)}>Retry</button></div>}
                {!loading && !error && properties.length === 0 && <div className={styles.empty}><h3>{page > 1 ? "You have reached the end of these results" : activeFilters.length === 0 ? "Verified property offers are coming to this marketplace" : "No reviewed property offers match these filters"}</h3><p>Sale and rental offers appear after submission and photo review. Explore registered projects separately or be among the first to list your property.</p><div className="flex flex-wrap gap-3"><Link href={"/real-estate/registry" + ((activeFilters.find(([key]) => key === "city" || key === "query")?.[1]) ? "?q=" + encodeURIComponent((activeFilters.find(([key]) => key === "city" || key === "query")?.[1] || "").slice(0,70)) : "")} className={`gth-btn gth-btn-gold ${styles.button}`}>Research registered projects</Link><Link href="/real-estate/post-property" className={`gth-btn ${styles.button}`}>Submit a property for review</Link>{activeFilters.length > 0 && <button className={`gth-btn ${styles.button}`} onClick={reset}>Clear search filters</button>}</div></div>}
                {!loading && !error && view === "map" && <div className={styles.empty}><p>{coordinates.length} results on this page have stored coordinates. Map pins are not location verification.</p>{coordinates.length ? <div className="h-[450px] rounded-xl overflow-hidden"><MapWrapper data={coordinates} /></div> : <p>No mapped listings on this page. Switch to the grid to explore the available records.</p>}</div>}
                {!loading && !error && view === "list" && <div className={styles.grid}>{visibleProperties.map(property => <ExplorerCard key={property.id…10692 tokens truncated…   {item.visualCredit&&<p className="mt-2"><DiscoveryPhotoCredit photo={item.visualCredit}/></p>}
       <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
        <span className="rounded-full border border-[var(--border)] px-2.5 py-1">Country: {item.country||"Not recorded"}</span>
        {item.region&&<span className="rounded-full border border-[var(--border)] px-2.5 py-1">{item.region}</span>}
       </div>
       <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <button type="button" aria-pressed={isCompared} onClick={()=>toggleCompare(item.slug)}
         className={"inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold "+(isCompared?"border-[var(--gold)] bg-[var(--bg)]":"border-[var(--border)]")}>
         {isCompared?<Check size={15}/>:<GitCompareArrows size={15}/>} {isCompared?"Comparing":"Compare"}
        </button>
        <Link href={destinationDetailHref(item)} className="gth-btn-gold inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-semibold">
         Explore guide <ArrowRight size={15}/>
        </Link>
       </div>
       <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-3 text-xs">
        <Link className="inline-flex min-h-8 items-center gap-1 underline underline-offset-4" href={"/hotels?view=booking&city="+encodeURIComponent(item.title)+"&destination="+encodeURIComponent(item.slug)+(destinationCountryCode(item.country,item.countryCode)?"&country="+destinationCountryCode(item.country,item.countryCode):"")}><Hotel size={13}/> Hotels</Link>
        <Link className="inline-flex min-h-8 items-center gap-1 underline underline-offset-4" href={"/tours?city="+encodeURIComponent(item.title)+"#discover"}><Columns3 size={13}/> Tours</Link>
        <Link className="inline-flex min-h-8 items-center gap-1 underline underline-offset-4" href={destinationFlightHref(item.title,destinationCountryCode(item.country,item.countryCode))}><Plane size={13}/> Flights</Link>
       </div>
      </div>
     </article>;
    })}
   </div>
  )}
  {compared.length>0&&<div className="sticky bottom-16 z-30 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--gold)] bg-[var(--card)] p-3 shadow-lg md:bottom-4">
   <div className="min-w-0">
    <p className="text-sm font-semibold">{compared.length}/3 destinations selected</p>
    <p className="max-w-[240px] truncate text-xs text-[var(--text-soft)] sm:max-w-lg">{compared.map(item=>item.title).join(" · ")}</p>
   </div>
   <div className="flex gap-2">
    <button type="button" className="min-h-10 rounded-lg border border-[var(--border)] px-3 text-xs" onClick={()=>{setSelected([]);setNotice("");}}>Clear</button>
    <button type="button" onClick={()=>dialog.current?.showModal()} className="gth-btn-gold inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold"><GitCompareArrows size={15}/> Compare</button>
   </div>
  </div>}
  <dialog ref={dialog} aria-label="Compare destination research" className="m-auto max-h-[90dvh] w-[min(94vw,1000px)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] p-0 text-[var(--text)] shadow-2xl backdrop:bg-black/70">
   <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-4 py-3 sm:px-6">
    <div><p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-soft)]">Research workspace</p><h3 className="text-lg font-bold">Compare destination details</h3></div>
    <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close comparison" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)]"><X size={18}/></button>
   </div>
   <div className="grid grid-flow-col auto-cols-[minmax(220px,1fr)] gap-3 overflow-x-auto p-4 sm:p-6">
    {compared.map(item=><div key={item.slug} className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
     <h4 className="break-words text-sm font-bold">{item.title}</h4>
     <dl className="mt-3 space-y-3 text-xs">
      <div><dt className="text-[var(--text-soft)]">Country</dt><dd className="mt-1 font-medium">{item.country||"Not recorded"}</dd></div>
      <div><dt className="text-[var(--text-soft)]">Region</dt><dd className="mt-1 font-medium">{item.region||"Not recorded"}</dd></div>
      <div><dt className="text-[var(--text-soft)]">Content type</dt><dd className="mt-1 font-medium">{item.location}</dd></div>
     </dl>
     <label className="mt-4 block text-xs font-medium">My private notes
      <textarea rows={3} maxLength={1500} value={notes[item.slug]||""} onChange={event=>changeNote(item.slug,event.target.value)}
       placeholder="Questions to check before booking" className="mt-2 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2 text-xs"/>
     </label>
     <Link href={destinationDetailHref(item)} className="mt-4 inline-flex min-h-10 items-center gap-1 text-xs font-semibold underline"><BookOpen size={14}/> Open guide</Link>
    </div>)}
   </div>
   <p className="px-4 pb-5 text-xs leading-5 text-[var(--text-soft)] sm:px-6">Private notes stay on this device. Editorial geography and images do not prove accommodation availability, ticket inventory, provider partnership or AI verification.</p>
  </dialog>
 </>;
}
