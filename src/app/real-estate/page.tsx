"use client"

import {MarketBar,ProjectTools} from "@/components/property/MarketTools"
import PublicWebVitals from "@/components/partners/PublicWebVitals";
import LeadModal from "@/components/property/LeadModal"
import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import type { User } from "@supabase/supabase-js"
import { ArrowUpRight, Check, Compass, GitCompareArrows, Heart, Info, ShieldCheck, LayoutGrid, LockKeyhole, Map, SlidersHorizontal, Sparkles, X } from "lucide-react"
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
import { parseRegistryFilters, REGISTRY_LOCALITY_CHIPS } from "@/lib/real-estate/registry-search"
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

const MICRO_MARKET_SHORTCUTS = ["Andheri", "Borivali", "Kurla", "Thane West", "Dombivli", "Palava", "Panvel", "Kharghar"] as const
const resultsLocalities = [...REGISTRY_LOCALITY_CHIPS, ...MICRO_MARKET_SHORTCUTS]
const workspaceAction = "inline-flex min-h-11 items-center gap-1.5 text-[var(--text)]"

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

    const [checkedOnly,setCheckedOnly]=useState(false)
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
        for (const [key,value] of Object.entries(values)) if (["bedrooms","possession","minPrice","maxPrice","currency","type","query"].includes(key)) {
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
    const registryLocality = resultsLocalities.find(city => city.toLowerCase() === registryQuery.toLowerCase())
    const [requirementOpen,setRequirementOpen]=useState(false)
    const buyerRequirement = <Link href="#buyer-requirement" onClick={event=>{event.preventDefault();setRequirementOpen(true)}} className="gth-btn gth-btn-gold inline-flex min-h-11 items-center">Share buyer requirement</Link>
    return <main className={`gth-container ${styles.page}`}>
        {requirementOpen && <LeadModal property={null} initialIntent="pricing_enquiry" onClose={()=>setRequirementOpen(false)}/>}
      <PublicWebVitals/>
        <div id="property-search" className="scroll-mt-24"><ExplorerHero heroMediaUrls={heroMedia} query={discovery === "registry" ? registryDraft : query} onQuery={discovery === "registry" ? setRegistryDraft : setQuery} onSearch={updateSearch} loading={discovery === "offers" && loading} intent={discovery === "registry" ? "registry" : activeFilters.find(([key]) => key === "listing")?.[1] || "buy"} onIntent={applyIntent} filters={Object.fromEntries(activeFilters)} onRefine={refine} onFilters={openFilters} /></div>
        <section aria-label="Property search workspace" className="gth-glass mt-3 rounded-2xl border border-[var(--border)] px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--border)] pb-2">
            <div role="group" aria-label="Property result type" className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-1">
              <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[var(--text)] aria-pressed:[background:var(--btn-bg)] aria-pressed:text-[var(--btn-text)]" aria-pressed={discovery === "registry"} onClick={() => {setDiscovery("registry");setFiltersOpen(false)}}>Registered projects</button>
              <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-[var(--text)] aria-pressed:[background:var(--btn-bg)] aria-pressed:text-[var(--btn-text)]" aria-pressed={discovery === "offers"} onClick={() => {setDiscovery("offers");load(1)}}>Sale & rental offers</button>
            </div>
            <div role="group" aria-label="Property workspace" className="flex flex-wrap items-center gap-x-4 text-sm">
              <Link className={workspaceAction} href="/real-estate/saved"><Heart size={15} aria-hidden="true"/>Saved {savedCount}</Link>
              <button type="button" className={workspaceAction} onClick={() => setDialog({kind:"compare",properties:compared})}><GitCompareArrows size={15} aria-hidden="true"/>Compare {compared.length}</button>
              <a className={workspaceAction} href="#buyer-tools">Buyer tools</a>
            </div>
          </div>
          <div className="pt-2">
            <MarketBar embedded registry={discovery==="registry"} search={discovery==="registry"?registryQuery:query} filters={discovery==="registry"?{}:Object.fromEntries(activeFilters)}
              choose={term=>{setRegistryDraft(term);updateSearch(term)}}
              refine={values=>refine(discovery==="registry"?{query:registryQuery,...values}:values)}
              checked={discovery==="registry" && checkedOnly}
              toggle={()=>{setDiscovery("registry");setFiltersOpen(false);setCheckedOnly(discovery!=="registry" || !checkedOnly)}}/>
          </div>
          <div className="mt-1 flex flex-wrap items-start gap-x-3 text-xs sm:gap-x-5 text-[var(--text-soft)]">
            <details className="min-w-0">
              <summary className="min-h-11 cursor-pointer py-3.5 font-semibold"><span className="hidden sm:inline">Explore </span>Micro-markets</summary>
              <div className="mb-2 flex flex-wrap gap-2" aria-label="Micro-market shortcuts">
                {MICRO_MARKET_SHORTCUTS.map(place => <button key={place} type="button" className="gth-badge min-h-11" onClick={() => {setRegistryDraft(place);updateSearch(place)}}>{place}</button>)}
                <Link href="/real-estate/markets" className="inline-flex min-h-11 items-center underline">View market guides</Link>
              </div>
            </details>
            <details className="min-w-0">
              <summary className="min-h-11 cursor-pointer py-3.5 font-semibold"><span className="sm:hidden">About this data</span><span className="hidden sm:inline">How listings and registry records differ</span></summary>
              <p className="max-w-xl leading-6">Sale and rental offers need approved photographs. Registry records describe registered projects; they do not confirm availability.</p>
              <div className="flex flex-wrap gap-x-4">
                <button type="button" className={workspaceAction} onClick={() => showInfo("ranking")}><Sparkles size={14} aria-hidden="true"/>Ranking explained</button>
                <button type="button" className={workspaceAction} onClick={() => showInfo("verification")}><ShieldCheck size={14} aria-hidden="true"/>Source &amp; review status</button>
              </div>
            </details>
            <Link className="inline-flex min-h-11 items-center underline underline-offset-2 sm:ml-auto" href="/real-estate/post-property" aria-label="List your property / Developer partner"><span className="sm:hidden">List property</span><span className="hidden sm:inline">List your property / Developer partner</span></Link>
          </div>
        </section>
        {discovery === "registry" && <>
          {registryValidation && <p role="alert" className="mt-3 text-sm">{registryValidation}</p>}
          <RegistryDiscovery query={registryQuery} locality={registryLocality} checkedOnly={checkedOnly}
            primaryAction={buyerRequirement}
            featured={!registryQuery && !checkedOnly && <RegistryPhotoProjectsView projects={registryProjects} mediaUrls={registryMedia}/>}
            photos={registryQuery || checkedOnly ? registryProjects.map(row=>({id:row.id,url:registryMedia[String(row.id)],attribution:row.attribution})):[]}
            attempt={registryAttempt} currency={investorCurrency}/>
          <p className="mt-2 text-xs text-[var(--text-soft)]">District snapshot records: <a className="underline" href="https://askrera.com/data/maharera-registered-projects/">AskRera</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Filtered to Thane and Raigad; snapshot data is not live official verification.</p>
        </>}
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
                    <div className={styles.resultActions}>{buyerRequirement}<label><span className="sr-only">Sort properties</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="latest">Recently added</option><option value="ai">Smart Ranked</option><option value="price_low">Price: low to high</option><option value="price_high">Price: high to low</option></select></label><button className={styles.iconButton} aria-pressed={view === "list"} aria-label="Property grid" onClick={() => setView("list")}><LayoutGrid size={16} />{view === "list" && <Check size={12} aria-hidden="true" />}</button><button className={styles.iconButton} aria-pressed={view === "map"} aria-label="Map view" onClick={() => setView("map")}><Map size={16} />{view === "map" && <Check size={12} aria-hidden="true" />}</button></div>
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
                {!loading && !error && (view === "list" || view === "map") && <div className={styles.grid}>{visibleProperties.map(property => <ExplorerCard key={property.id} property={property} displayImage={listingMedia[String(property.id)]??null} currency={investorCurrency} selected={compared.some(item => item.slug === property.slug)} compareFull={compared.length >= 3} onCompare={() => setCompared(previous => compareSelection(previous, property))} onInfo={kind => showInfo(kind, property)} />)}</div>}
                <nav aria-label="Property result pages" className={styles.pagination}><button disabled={loading || page === 1} onClick={() => changePage(page - 1)}>Previous</button><span>Page {page}</span><button disabled={loading || Boolean(error) || !hasNext} onClick={() => changePage(page + 1)}>Next</button></nav>
                <section className={styles.researchTip}><Compass size={25} /><div><h3>A good decision starts with good questions.</h3><p>Compare the recorded details, check the official registration and request current availability before your next step.</p><div className="mt-2 flex flex-wrap gap-3"><Link href="/real-estate/tools" className="text-xs underline">Explore property tools ↗</Link><Link href="/real-estate/guides" className="text-xs underline">Read property research guides ↗</Link></div></div></section>
            </section>
        </div>
        </div>
        <CampaignPromotions slot="discovery" textOnly/>
        <section aria-labelledby="private-workspace-title" className="gth-glass mt-8 rounded-2xl p-5"><h2 id="private-workspace-title" className="text-lg font-semibold">Keep your property research together</h2><p className="mt-2 text-sm">Save questions, plan a personal visit reminder and track your research on this device.</p><Link href="/real-estate/saved#research-workspace" className="gth-btn mt-4 inline-flex min-h-11 items-center">Private buyer workspace</Link></section>
        <Link href="/real-estate/nri-shortlist" className="gth-btn-gold mb-2 inline-flex min-h-11 items-center rounded-xl px-4">Thane–Palava NRI shortlist &amp; cost estimate</Link>
        <NriInvestorDesk currency={investorCurrency} onCurrencyChange={setInvestorCurrency}/>
        <ProjectTools title={discovery==="registry"?registryQuery||"Registered projects":query||"Property offers"} location={discovery==="offers"?activeFilters.map(([k,v])=>k+" = "+v).join(" · "):"MahaRERA"}/>
        <section id="buyer-tools" className="mt-10 scroll-mt-24"><div className="flex flex-wrap items-center justify-between gap-3"><p className="gold-text text-xs uppercase tracking-widest">Buyer planning</p><Link href="/real-estate/tools#buyer-planning-studio" className="gth-btn inline-flex min-h-11 items-center">Ownership cost & affordability</Link></div><div className="mt-4 grid items-start gap-6 lg:grid-cols-2"><HomeLoanCalculator /><AreaConverter /></div></section>
        <EcosystemPromotions textOnly />
        <div className={styles.support}><GlobalMarkets /><Link href="/real-estate/registry" className="gth-btn mt-4 inline-flex min-h-11 items-center">Search & compare registry projects</Link><TrustStandard /></div>
        <section className={styles.submit}><div><h2>Owners, developers & channel partners</h2><p>List a resale home, rental, new launch, commercial space or plot. Add real photographs, specifications and your asking price for independent review.</p><p className="mt-3 text-xs">Create your account → Submit property & rights evidence → Listing and photo review → Publication. Registration is checked separately; a submission is never an automatic verification.</p></div><Link href="/real-estate/post-property" className={`gth-btn gth-btn-gold ${styles.button}`}>List your property<ArrowUpRight size={15} /></Link></section>
        <CampaignPromotions slot="planning" textOnly/>
        {compared.length > 0 && <section className={styles.compareTray} aria-label="Selected property comparison"><strong><GitCompareArrows size={17} />{compared.length} selected</strong><div className={styles.compareNames}>{compared.map(property => <button key={property.slug} onClick={() => setCompared(previous => previous.filter(item => item.slug !== property.slug))} aria-label={`Remove ${property.title} from comparison`}><span>{property.title}</span><X size={12} /></button>)}</div><button className={styles.compareClear} onClick={() => setCompared([])}>Clear</button><button className={`gth-btn gth-btn-gold ${styles.button}`} disabled={compared.length < 2} onClick={() => setDialog({ kind:"compare", properties:compared })}>Compare<ArrowUpRight size={14} /></button></section>}
        {dialog && <ExplorerDialog state={dialog} onClose={() => setDialog(null)} />}
        <BottomNav user={user} />
    </main>
}
