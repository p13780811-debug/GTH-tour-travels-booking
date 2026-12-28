// ============================================================================
// 🌍 GTH PRO — HOTELS GLOBAL 2026
// 🏆 WORLD-CLASS MOBILE-FIRST + PREMIUM DESKTOP EXPERIENCE
// ✅ MOBILE UI PRESERVED
// ✅ DESKTOP RESTORED + UPGRADED
// ✅ LEFT SIDEBAR INTERNATIONAL BOOKING STYLE
// ✅ REAL ESTATE TAB RETURNED
// ✅ HORIZONTAL CATEGORY SYSTEM
// ✅ NO BROKEN OVERFLOW
// ✅ ECOSYSTEM TOKENS ONLY
// ============================================================================

"use client";
import {MODULE_HEROES} from "@/lib/destinations/visual-media";

import TravelSectionNav from "@/components/travel/TravelSectionNav";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {useHotelSearchParams,HOTEL_SEARCH_QUERY_EVENT} from "@/components/hotel/useHotelSearchParams";
import Image from "next/image";
import Link from "next/link";
import HotelCatalogPulse from "@/components/hotel/HotelCatalogPulse";
import HotelPropertyImage from "@/components/hotel/HotelPropertyImage";
import {directMarketplaceHref} from "@/lib/travel/direct-property-marketplace";
import HotelBookingExperience from "@/components/hotel/HotelBookingExperience";
import HotelOptionSelector from "@/components/hotel/HotelOptionSelector";
import HotelDiscoveryShowcase from "@/components/hotel/HotelDiscoveryShowcase";
import HotelsDiscoveryPlacement from "@/components/hotel/HotelsDiscoveryPlacement";
import {hotelCurrency} from "@/lib/travel/hotel-currency";
import {hotelSearchParams,validatedHotelStay} from "@/lib/travel/hotel-search-params";
import {findHotelDestination,resolveReviewedHotelRoute} from "@/lib/travel/hotel-reviewed-destinations";
import {cleanHotelDestination,hotelWhiteLabelSearchUrl} from "@/lib/travel/hotel-routing";
import styles from "./HotelsLanding.module.css";

import {
    Search,
    MapPin,
    CalendarDays,
    Users,
    Star,
    Plane,
    Hotel,
    Car,
    Building2,
    Sparkles,
    ShieldCheck,
    Wifi,
    Waves,
    Dumbbell,
    Coffee,
    ChevronRight,
    Globe2,
    Crown,
    TrendingUp,
    Brain,
    Clock3,
    Diamond,
    Radar,
    Orbit,
    Filter,
    BedDouble,
    Bath,
    Utensils,
    Mountain,
    Trees,
} from "lucide-react";

export const dynamic = "force-dynamic";

// ============================================================================
// DATA ENGINE
// ============================================================================

type HotelListing = {
    id: string | number;
    name: string;
    city: string;
    image: string;
    stars: number | null;
    affiliate_link: string | null;
    booking_ready?: boolean;
    category?: string;
    country?: string | null;
    source?: string;
    source_url?: string | null;
    hotel_website?: string | null;
    location_scope?: string;
    image_attribution?: {author:string;license:string;license_url:string;commons_page:string}|null;

};

// Only results returned by the hotel's public listing API are displayed here.

// ============================================================================
// PAGE
// ============================================================================

function HotelsContent() {
    const pathname=usePathname();
    const workspacePath=pathname.startsWith("/app/hotels")?"/app/hotels":"/hotels";
    const params = useHotelSearchParams();
    const router=useRouter();
    const currency=hotelCurrency(params.get("currency"));
    // Location text is a supplier booking hint; research directory is opt-in.
    const directoryRequested = params.get("view") === "directory" || params.get("directory") === "1" || pathname==="/app/hotels/directory";
    // One URL-owned mode, not an optimistic state competing with a delayed
    // Next navigation. Same-page tabs change the current browser query
    // synchronously and notify the existing hotel query subscribers.
    const hotelMode:"booking"|"directory"=directoryRequested?"directory":"booking";
    const chooseHotelMode=(mode:"booking"|"directory")=>{
      const url=new URL(window.location.href);
      url.searchParams.delete("directory");
      url.searchParams.set("view",mode);
      if(url.pathname!==workspacePath){
        router.replace(workspacePath+"?"+url.searchParams.toString(),{scroll:false});
        return;
      }
      window.history.replaceState(null,"",url);
      window.dispatchEvent(new Event(HOTEL_SEARCH_QUERY_EVENT));
    };

    const initialDestination = (params.get("destination")||"").trim().slice(0,80);
    const initialName = (params.get("name") || "").trim().slice(0, 80);
    const initialCity = params.get("city")?.trim() || (initialDestination ? initialDestination.replaceAll("-", " ") : "");
    const countryInput=params.getAll("country").length===1?(params.get("country")||"").toUpperCase():"";
    const initialCountry=/^[A-Z]{2}$/.test(countryInput)?countryInput:"";
    const discoveryCity=cleanHotelDestination(initialCity)||"";
    const discoveryCountry=initialCountry||findHotelDestination(discoveryCity)?.[1]||"";
    const initialStay=validatedHotelStay(params.get("checkin")??undefined,params.get("checkout")??undefined,params.get("adults")??undefined);
    const initialCheckin=initialStay?.checkin??"", initialCheckout=initialStay?.checkout??"";
    const initialAdults=/^(?:[1-9]|1[0-9]|20)$/.test(params.get("adults")||"")?Number(params.get("adults")):2;
    const [search, setSearch] = useState(initialCity);
    const [requestedCity, setRequestedCity] = useState(initialCity);
    const [nameFilter, setNameFilter] = useState(initialName);
    const [searchName, setSearchName] = useState(initialName);
    const [sort, setSort] = useState<"name_asc"|"name_desc">("name_asc");
    const [sourceFilter, setSourceFilter] = useState<"all"|"partner"|"directory">("all");
    const [requestedDestination,setRequestedDestination]=useState(initialDestination);
    const [selectedCountry,setSelectedCountry]=useState(initialCountry);
    const [requestedCountry,setRequestedCountry]=useState(initialCountry);
    const initialCategory = ["hotel","hostel","guest_house","motel","apartment","resort"].includes(params.get("category") || "") ? params.get("category")! : "";
    const [category,setCategory]=useState(initialCategory);
    useEffect(()=>setCategory(initialCategory),[initialCategory]);
    const [checkin,setCheckin]=useState(initialCheckin);
    const [checkout,setCheckout]=useState(initialCheckout);
    const [guests,setGuests]=useState(initialAdults);
    useEffect(()=>{setCheckin(initialCheckin);setCheckout(initialCheckout);setGuests(initialAdults);},[initialCheckin,initialCheckout,initialAdults]);
    const [dateError,setDateError]=useState("");
    const [mobileFiltersOpen,setMobileFiltersOpen]=useState(false);
    useEffect(()=>{
        if(!mobileFiltersOpen)return;
        const dismiss=(event:KeyboardEvent)=>{if(event.key==="Escape")setMobileFiltersOpen(false);};
        window.addEventListener("keydown",dismiss);
        return ()=>window.removeEventListener("keydown",dismiss);
    },[mobileFiltersOpen]);
    const stayParams=new URLSearchParams({currency});
    const validDates=validatedHotelStay(checkin,checkout,String(guests));
    if(validDates){stayParams.set("checkin",validDates.checkin);stayParams.set("checkout",validDates.checkout);}
    if(Number.isSafeInteger(guests)&&guests>=1&&guests<=20)stayParams.set("adults",String(guests));
    const staySuffix=stayParams.size?"?"+stayParams.toString():"";
    const [hotels, setHotels] = useState<HotelListing[]>([]);
    const [total, setTotal] = useState(0);
    const queryKey = JSON.stringify([requestedDestination,requestedCity,nameFilter,requestedCountry,category,sort,sourceFilter]);
    const activeQueryRef = useRef(queryKey);
    const cursorRef=useRef<string|null>(null);
    // Every API page MUST carry the identical search scope and filters.
    const hotelParamsFor = (pageNumber: number) => hotelSearchParams({
        destination:requestedDestination,city:requestedCity,name:nameFilter,
        country:requestedCountry,category,sort,source:sourceFilter
    },pageNumber);
    const selectedType = (({
        hotel:"Hotels",hostel:"Hostels",guest_house:"Guest houses",
        motel:"Motels",apartment:"Apartments",resort:"Resorts"
    } as Record<string,string>)[category] ?? "Accommodations");

    const [retryCount,setRetryCount]=useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        setSearch(initialCity);
        setRequestedCity(initialCity);
        setNameFilter(initialName);
        setSearchName(initialName);
        setRequestedDestination(initialDestination);
        setSelectedCountry(initialCountry);
        setRequestedCountry(initialCountry);
    }, [initialCity, initialName,initialDestination,initialCountry]);

    useEffect(() => {
        if (hotelMode !== "directory") return;
        const controller = new AbortController();
        setHotels([]);
        activeQueryRef.current = queryKey;
        cursorRef.current=null;
        setTotal(0);
        setLoadingMore(false);
        setLoading(true);
        setError("");

        setPage(1);
        setHasMore(false);
        const timeoutId=window.setTimeout(()=>{
            controller.abort();
            setError("The independent hotel directory did not respond. Booking search remains available.");
            setLoading(false);
        },12000);

        async function loadHotels() {
            try {
                const hotelParams = hotelParamsFor(1);
                const response = await fetch(`/api/hotels?${hotelParams}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error("Hotel listings unavailable");
                const data: unknown = await response.json();
                if (!Array.isArray(data)) throw new Error("Unexpected hotel response");
                if (!controller.signal.aborted) {
                    const apiTotal = Number(response.headers.get("X-GTH-Total"));
                    setHotels(data as HotelListing[]);
                    cursorRef.current=response.headers.get("X-GTH-Next-Cursor");
                    setTotal(Number.isSafeInteger(apiTotal) && apiTotal >= 0 ? apiTotal : data.length);
                    setHasMore(response.headers.get("X-GTH-Has-More") === "true");
                    if(response.headers.get("X-GTH-Partial")==="true")
                        setError("Some hotel directory sources are temporarily unavailable; the displayed records are incomplete.");
                }
            } catch {
                if (!controller.signal.aborted) setError("Hotel search is currently unavailable. Please try again later.");
            } finally {
                window.clearTimeout(timeoutId);
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadHotels();
        return () => {window.clearTimeout(timeoutId);controller.abort();};
    // Query key uniquely identifies a filter combination; it resets paging on every change.
    }, [queryKey,retryCount,hotelMode]);

    async function loadMoreHotels() {
        if (loadingMore || loading || !hasMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        const startedFor = queryKey;
        try {
            const hotelParams = hotelParamsFor(nextPage);
            if(cursorRef.current)hotelParams.set("cursor",cursorRef.current);
            const response = await fetch(`/api/hotels?${hotelParams}`, { cache: "no-store" });
            if(response.status===400&&cursorRef.current&&activeQueryRef.current===startedFor){cursorRef.current=null;setRetryCount(n=>n+1);return;}
            if (!response.ok) throw new Error("Hotel page unavailable");
            const incoming: unknown = await response.json();
            if (!Array.isArray(incoming)) throw new Error("Unexpected hotel response");
            if (activeQueryRef.current !== startedFor) return;
            setHotels(existing => {
                const byId = new Map(existing.map(item => [String(item.id),item]));
                for (const item of incoming as HotelListing[]) byId.set(String(item.id),item);
                return [...byId.values()];
            });
            cursorRef.current=response.headers.get("X-GTH-Next-Cursor");
            setPage(nextPage);
            setHasMore(response.headers.get("X-GTH-Has-More") === "true" && incoming.length > 0);
            setError("");
        } catch {
            if(activeQueryRef.current === startedFor)setError("More hotel listings could not be loaded. Please retry.");
        } finally {
            if(activeQueryRef.current === startedFor)setLoadingMore(false);
        }
    }

    const runSearch = () => {
        setDateError("");
        const city=search.trim();
        const hotelName=searchName.trim();
        if(city && (city.length<2||city.length>80||
          !/^[\p{L}\p{M}\s.'-]+$/u.test(city))){
            setDateError("Enter a valid city or destination (2–80 letters).");
            return;
        }
        if(hotelName && (hotelName.length<2||hotelName.length>80||
          !/^[\p{L}\p{M}\p{N}\s.'&-]+$/u.test(hotelName))){
            setDateError("Enter a valid hotel name (2–80 characters).");
            return;
        }
        if(selectedCountry && !/^[A-Z]{2}$/.test(selectedCountry)){
            setDateError("Choose a valid country.");
            return;
        }
        if(Boolean(checkin)!==Boolean(checkout)){
            setDateError("Choose both check-in and check-out dates, or leave both empty.");
            return;
        }
        if(checkin){
            const from=new Date(checkin+"T00:00:00Z");
            const to=new Date(checkout+"T00:00:00Z");
            const nights=(to.getTime()-from.getTime())/86400000;
            if(!Number.isFinite(nights)||!Number.isFinite(from.getTime())||
               from.toISOString().slice(0,10)!==checkin ||
               !Number.isFinite(to.getTime())||to.toISOString().slice(0,10)!==checkout||
               checkin<new Date().toISOString().slice(0,10)||nights<1||nights>90){
                setDateError("Choose valid future dates for a stay of 1–90 nights.");
                return;
            }
        }
        if(!Number.isSafeInteger(guests)||guests<1||guests>20){
            setDateError("Choose 1–20 adult guests.");
            return;
        }
        setNameFilter(hotelName);
        setCategory("");
        setRequestedDestination("");
        setRequestedCity(city);
        setRequestedCountry(selectedCountry);
        document.getElementById("hotel-results")?.scrollIntoView({behavior:"smooth",block:"start"});
    };

    const searchBookableHotels = () => {
        const city=search.trim();
        if(!city || city.length>80 || !/^[\p{L}\p{M}\s.'-]+$/u.test(city)){
            setDateError("Enter a valid city or destination first.");
            return;
        }
        if(Boolean(checkin)!==Boolean(checkout)){
            setDateError("Choose both check-in and check-out dates, or leave both blank.");
            return;
        }
        const stay=checkin?validatedHotelStay(checkin,checkout,String(guests)):null;
        if(checkin&&!stay){setDateError("Choose valid future hotel stay dates (1–90 nights).");return;}
        if(!Number.isInteger(guests)||guests<1||guests>20){
            setDateError("Choose 1–20 adult guests.");
            return;
        }
        const target=resolveReviewedHotelRoute({destination:city,countryCode:selectedCountry||undefined,currency,adults:guests,checkIn:stay?.checkin,checkOut:stay?.checkout});
        if(target.status==="ready"){window.location.assign(target.url);return;}
        setDateError(target.status==="invalid"?"Check your destination and stay details.":"This directory city has no reviewed booking ID. Use the official worldwide booking search to choose the exact destination.");
    };

    const directoryBooking=resolveReviewedHotelRoute({destination:requestedCity,countryCode:requestedCountry||undefined,currency,adults:guests,checkIn:validDates?.checkin,checkOut:validDates?.checkout});
    const exactDirectoryBooking=directoryBooking.status==="ready";
    const directoryBookingHref=exactDirectoryBooking?directoryBooking.url:directoryBooking.status==="unmapped"?directoryBooking.url:hotelWhiteLabelSearchUrl(currency);

    const exploreIndia = (city = "") => {
        setSearch(city);
        setSearchName("");
        setNameFilter("");
        setCategory("");
        setRequestedDestination("");
        setRequestedCity(city);
        setSelectedCountry("IN");
        setRequestedCountry("IN");
        document.getElementById("hotel-results")?.scrollIntoView({behavior:"smooth",block:"start"});
    };

    const featuredDestinations = [
      {city:"Mumbai",slug:"mumbai",image:"/images/cities/mumbai.jpg"},
      {city:"Goa",slug:"goa",image:"/images/cities/goa.jpg"},
      {city:"Dubai",slug:"dubai",image:"/images/cities/dubai.jpg"},
      {city:"London",slug:"london",image:"/images/cities/london.jpg"},
      {city:"Singapore",slug:"singapore",image:"/images/cities/singapore.jpg"},
      {city:"Tokyo",slug:"tokyo",image:"/images/cities/tokyo.jpg"},
    ] as const;

    return (
        <div className={`${styles.page} min-h-screen bg-[var(--bg)] text-[var(--text)] min-w-0`}>
            {/* ========================================================================= */}
            {/* HERO */}
            {/* ========================================================================= */}

            <section className={styles.hero} data-travel-hero="true" aria-labelledby="hotel-hero-title">

                <div className={styles.inner}>
                    {/* TITLE */}
                    <div className={styles.intro}>
                        <div className={"gth-glass "+styles.heroCopy}>
                            <p className={styles.eyebrow}><Orbit size={14} aria-hidden="true" /> GTH PRO · Global stays</p>
                            <h1 id="hotel-hero-title" className={styles.title}>
                                Discover Hotels <span>Around the World</span>
                            </h1>
                            <p className={styles.description}>
                                City breaks, coastal escapes, a little room to unwind.
                                Find a stay that fits your next journey.
                            </p>
                        </div>
                        <figure className={styles.visual}>
                            <Image src={MODULE_HEROES.hotels.image} alt="" fill unoptimized sizes="(min-width: 1280px) 1232px, 100vw" className="object-cover" />
                            <figcaption><MapPin size={14} aria-hidden="true" /> <span>Illustrative visual</span></figcaption>
                        </figure>
                    </div>

                    <div className={styles.controlsBar}><div className={styles.modes} role="group" aria-label="Hotel experience">
                        <button type="button" className={styles.modeButton} aria-pressed={hotelMode === "booking"}
                            onClick={() => chooseHotelMode("booking")}><BedDouble size={17} aria-hidden="true" /> Book a stay</button>
                        <button type="button" className={styles.modeButton} aria-pressed={hotelMode === "directory"}
                            onClick={() => chooseHotelMode("directory")}><Globe2 size={17} aria-hidden="true" /> Hotel directory</button>
                    </div></div>
                    {/* Destination booking guidance is owned by the existing supplier SearchBar. */}
                    {/* SEARCH */}
                    {hotelMode === "booking" && <div id="hotel-booking-experience" className="scroll-mt-24"><HotelBookingExperience currency={currency} searchPath={workspacePath} directHandoff><HotelOptionSelector currency={currency} marketplaceMode embedded/></HotelBookingExperience></div>}
                    {hotelMode === "directory" && <div className="mt-8 gth-glass border border-[var(--border)] rounded-3xl p-3 md:p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto] gap-3">
                            <div className="flex items-center gap-3 bg-[var(--card)] rounded-2xl px-4 py-4 min-w-0">
                                <MapPin
                                    className="text-[var(--text-soft)] shrink-0"
                                    size={20}
                                />

                                <input
                                    aria-label="Hotel city or destination"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) =>
                                        e.key === "Enter" && runSearch()
                                    }
                                    placeholder="City, town or neighbourhood (e.g. Candolim)"
                                    className="bg-transparent outline-none text-sm w-full min-w-0"
                                />
                            </div>

                            <div className="flex items-center gap-3 bg-[var(--card)] rounded-2xl px-4 py-4">
                                <Search size={18} className="shrink-0 text-[var(--text-soft)]" />
                                <input aria-label="Hotel name" value={searchName} onChange={e=>setSearchName(e.target.value)}
                                    onKeyDown={e=>e.key==="Enter"&&runSearch()} maxLength={80}
                                    placeholder="Hotel name (optional)" className="bg-transparent outline-none text-sm w-full min-w-0" />
                            </div>
                            <div className="flex min-w-0 items-center gap-2 bg-[var(--card)] rounded-2xl px-3 py-3">
                                <CalendarDays className="shrink-0 text-[var(--text-soft)]" size={17} />
                                <label htmlFor="hotel-checkin" className="min-w-0 flex-1 text-xs font-semibold text-[var(--text-soft)]">Check-in
                                    <input id="hotel-checkin" aria-label="Hotel check-in" type="date" value={checkin} 
                                        onChange={e=>setCheckin(e.target.value)} className="mt-1 block w-full min-w-0 bg-transparent text-sm text-[var(--text)]" />
                                </label>
                            </div>
                            <div className="flex min-w-0 items-center gap-2 bg-[var(--card)] rounded-2xl px-3 py-3">
                                <CalendarDays className="shrink-0 text-[var(--text-soft)]" size={17} />
                                <label htmlFor="hotel-checkout" className="min-w-0 flex-1 text-xs font-semibold text-[var(--text-soft)]">Check-out
                                    <input id="hotel-checkout" aria-label="Hotel check-out" type="date" value={checkout} min={checkin||undefined}
                                        onChange={e=>setCheckout(e.target.value)} className="mt-1 block w-full min-w-0 bg-transparent text-sm text-[var(--text)]" />
                                </label>
                            </div>
                            <div className="flex min-w-0 items-center gap-2 bg-[var(--card)] rounded-2xl px-3 py-3">
                                <Users className="shrink-0 text-[var(--text-soft)]" size={17} />
                                <label htmlFor="hotel-guests" className="min-w-0 flex-1 text-xs font-semibold text-[var(--text-soft)]">Adult guests
                                    <input id="hotel-guests" aria-label="Hotel adult guests" type="number" value={guests} min={1} max={20} step={1}
                                        onChange={e=>setGuests(e.target.valueAsNumber)} className="mt-1 block w-full min-w-0 bg-transparent text-sm text-[var(--text)]" />
                                </label>
                            </div>

                            <div className="flex min-w-0 flex-col gap-2">
                                <button type="button" onClick={searchBookableHotels}
                                  className="gth-btn-gold min-h-12 rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2">
                                  <Search size={18} aria-hidden="true"/> Search bookable hotels
                                </button>
                                <button type="button" onClick={runSearch}
                                  className="gth-btn min-h-11 rounded-2xl px-4 py-2 text-xs font-semibold">
                                  Search OSM directory
                                </button>
                            </div>
                        </div>
                        {dateError&&<p role="alert" className="mt-3 text-sm text-[var(--text)]">{dateError}</p>}
                        <a className="gth-btn mt-3 inline-flex min-h-11 items-center px-4 text-sm" href={hotelWhiteLabelSearchUrl(currency)}>Open worldwide booking search</a>
                        <p className="mt-2 text-xs text-[var(--text-soft)]">Booking search opens a provider-operated hotel page; confirm dates, guests and final prices there. OSM map records are separate research, not room availability.</p>
                    </div>}
                </div>
            </section>
            <TravelSectionNav />
<section aria-label="Direct property marketplace" className="mx-auto max-w-7xl px-4 py-4 sm:px-6"><Link href={directMarketplaceHref(new URLSearchParams(params.toString()))} className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold">Explore direct property marketplace <ChevronRight size={16} aria-hidden="true"/></Link></section>
            <HotelDiscoveryShowcase initialCity={initialCity} currentMode={hotelMode} activeCategory={category} currency={currency} />
            {hotelMode === "booking" ? <div>
              {!initialName&&!params.has("placeId")&&!params.has("hotelId")&&(!initialCity||discoveryCity&&discoveryCountry ? <HotelsDiscoveryPlacement currency={currency} showOffers={false} initialArea={discoveryCity?{city:discoveryCity,country:discoveryCountry}:undefined} /> : <p role="status" className="mx-auto max-w-7xl px-4 py-5 text-sm text-[var(--text-soft)]">Select a country to explore local stays.</p>)}
              <section className={styles.guides} aria-labelledby="hotel-inspiration-title">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div><p className={styles.sectionLabel}>A change of scenery</p>
                    <h2 id="hotel-inspiration-title" className={styles.sectionTitle}>Where will you wake up next?</h2>
                    <p className="mt-2 text-sm text-[var(--text-soft)]">Explore the neighbourhoods before you choose your stay.</p>
                  </div>
                  <Link href="/destinations" className={styles.textLink}>Explore destinations <ChevronRight size={16} aria-hidden="true" /></Link>
                </div>
                <nav className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Featured travel destinations">
                  {featuredDestinations.map(place=><Link prefetch={false} key={place.slug} href={"/hotels/explore/"+place.slug}
                    className="gth-glass flex min-h-20 min-w-0 items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-4"
                    aria-label={"Explore "+place.city+" hotel guide"}>
                    <span className="min-w-0"><strong className="block text-base font-bold">{place.city}</strong>
                      <span className="mt-1 block text-xs text-[var(--text-soft)]">Local stay guide</span></span>
                    <ChevronRight size={17} className="shrink-0 text-[var(--gold)]" aria-hidden="true"/>
                  </Link>)}
                </nav>
                <p className="mt-3 text-xs text-[var(--text-soft)]">Destination images above are inspiration, not hotel inventory. Room photos, live prices and dates are confirmed during booking.</p>
              </section>
              <section className={styles.planning} aria-labelledby="hotel-planning-title">
                <div><p className={styles.sectionLabel}>A little planning. A better stay.</p><h2 id="hotel-planning-title" className={styles.sectionTitle}>Check in with confidence.</h2><p className="mt-3 max-w-lg text-sm leading-7 text-[var(--text-soft)]">Keep these three things in mind when comparing rooms. The final details are on your booking provider&apos;s page.</p>
                  <Link href="/hotels/list-your-property" className={styles.textLink}>Own a property? List it for free <ChevronRight size={16} aria-hidden="true" /></Link>
                </div>
                <div className={"gth-glass "+styles.checklist}>
                  <details><summary><MapPin size={18} aria-hidden="true" /> The right location</summary><p>Check the exact address, nearby transport and travel time to the places on your itinerary. A city name alone can cover a large area.</p></details>
                  <details><summary><ShieldCheck size={18} aria-hidden="true" /> The complete price</summary><p>Compare the total for your dates and guests, including taxes, mandatory fees, meals and room inclusions. Prices can change before confirmation.</p></details>
                  <details><summary><CalendarDays size={18} aria-hidden="true" /> The terms that fit your plans</summary><p>Review cancellation deadlines, payment timing, check-in rules and child or extra-bed policies before paying.</p></details>
                </div>
              </section>
            </div> : <>

            <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm">
                  <span className="font-semibold">Country</span>
                  <select aria-label="Country" value={selectedCountry}
                    onChange={e=>setSelectedCountry(e.target.value)}
                    className="min-h-8 bg-transparent text-[var(--text)] outline-none">
                    <option value="">Automatic / worldwide</option>
                    <option value="IN">India</option>
                    <option value="AE">United Arab Emirates</option>
                    <option value="GB">United Kingdom</option>
                    <option value="US">United States</option>
                    {selectedCountry&&!["IN","AE","GB","US"].includes(selectedCountry)&&<option value={selectedCountry}>{selectedCountry}</option>}
                  </select>
                </label>
                <button type="button" onClick={()=>exploreIndia()}
                  className="gth-btn-gold min-h-11 rounded-xl px-5 py-2 text-sm font-semibold">Explore India hotels</button>
                <a href="/hotels/list-your-property"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 py-2 text-sm font-semibold">
                  List your hotel for free
                </a>
              </div>
              <p className="mt-2 text-xs text-[var(--text-soft)]">Country coverage includes OSM regional extracts. A source record is not verified room inventory. For a city search, results may include entries lacking an independently confirmed country tag.</p>
              <nav aria-label="Explore hotel destination guides" className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4">
                {featuredDestinations.map(place=>
                  <Link key={place.slug} href={"/hotels?"+new URLSearchParams({view:"booking",city:place.city}).toString()}
                    className="group flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] sm:w-48">
                    <span className="relative block h-24 w-full overflow-hidden">
                      <Image src={place.image} alt={place.city+" destination scenery"} fill sizes="(max-width: 640px) 176px, 192px"
                        className="object-cover transition-transform duration-200 group-hover:scale-105"/>
                    </span>
                    <span className="flex min-h-12 items-center justify-between gap-2 px-3 text-sm font-semibold">
                      Find stays in {place.city}<ChevronRight size={15} aria-hidden="true"/>
                    </span>
                  </Link>
                )}
              </nav>
              <p className="text-xs text-[var(--text-soft)]">
                Destination photographs illustrate the cities, not any individual hotel. Property photos are displayed only from the listing source.
              </p>
            </section>
            <HotelCatalogPulse country={requestedCountry} category={category} onCategory={next=>{
                activeQueryRef.current = "";
                setLoadingMore(false);
                setCategory(next);
                document.getElementById("hotel-results")?.scrollIntoView({behavior:"smooth",block:"start"});
            }}/>

            {nameFilter && (
                <div role="status" className="mx-auto mt-5 max-w-7xl px-5 text-sm font-semibold text-[var(--text)]">
                    Matching hotel names: <span className="gold-text">{nameFilter}</span>
                    <span className="ml-2 text-[var(--text-soft)]">— source listings only; booking availability depends on partners.</span>
                </div>
            )}

            {/* ========================================================================= */}
            {/* MAIN GRID */}
            {/* ========================================================================= */}

            <section className="max-w-7xl mx-auto px-4 py-6">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
                    {/* ========================================================================= */}
                    {/* LEFT DESKTOP SIDEBAR */}
                    {/* ========================================================================= */}

                    {mobileFiltersOpen&&<button type="button" aria-label="Close hotel filter overlay"
                      className="fixed inset-0 z-40 bg-[var(--bg)] opacity-90 lg:hidden"
                      onClick={()=>setMobileFiltersOpen(false)}/>}
                    <aside id="hotel-filter-panel" aria-label="Hotel listing filters"
                      className={mobileFiltersOpen
                        ?"fixed inset-y-0 left-0 z-50 w-[min(90vw,350px)] overflow-y-auto border-r border-[var(--border)] bg-[var(--bg)] p-3 shadow-2xl lg:static lg:block lg:w-auto lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
                        :"hidden lg:block"}>
                        <div className="space-y-5 lg:sticky lg:top-24">
                            <button type="button" onClick={()=>setMobileFiltersOpen(false)}
                              className="mb-2 inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-semibold lg:hidden">
                              Close filters
                            </button>
                            {/* FILTERS */}
                            <div className="gth-glass border border-[var(--border)] rounded-3xl p-5">
                                <div className="flex items-center gap-2 mb-5">
                                    <Filter size={18} />
                                    <h3 className="font-bold text-lg">
                                        Hotel Filters
                                    </h3>
                                </div>

                                <div className="space-y-6">
                                    <div>
                                      <p className="text-xs font-semibold text-[var(--text-soft)]">Real property categories</p>
                                      <p className="mt-2 text-sm text-[var(--text-soft)]">Select source-attributed accommodation types above. Unverified hotel star ratings are intentionally not presented as filters.</p>
                                    </div>
                                    <fieldset className="space-y-2">
                                      <legend className="mb-3 text-sm font-semibold">Accommodation categories</legend>
                                      {[
                                        ["","All accommodations"],
                                        ["hotel","Hotels"],
                                        ["resort","Resorts"],
                                        ["guest_house","Guest houses"],
                                        ["apartment","Apartments"],
                                        ["hostel","Hostels"],
                                        ["motel","Motels"]
                                      ].map(([value,label])=>
                                        <label key={value} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm">
                                          <input type="radio" name="hotel-accommodation-category" checked={category===value}
                                            onChange={()=>{setCategory(value);setMobileFiltersOpen(false);}} className="accent-[var(--primary)]"/>
                                          <span>{label}</span>
                                        </label>
                                      )}
                                    </fieldset>
                                    <p className="text-xs text-[var(--text-soft)]">Categories use actual public source classifications; price, ratings, amenities and availability are not assumed.</p>
                                    {/* FEATURES */}
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-soft)] mb-3">
                                            Before you book
                                        </p>

                                        <div className="space-y-2">
                                            {[
                                                {
                                                    icon: Wifi,
                                                    label: "Confirm Wi-Fi access",
                                                },
                                                {
                                                    icon: Waves,
                                                    label: "Check pool availability",
                                                },
                                                {
                                                    icon: Dumbbell,
                                                    label: "Ask about gym facilities",
                                                },
                                                {
                                                    icon: Coffee,
                                                    label: "Confirm meal inclusions",
                                                },
                                                {
                                                    icon: ShieldCheck,
                                                    label: "Check safety and policies",
                                                },
                                            ].map((item, index) => (
                                                <div
                                                    key={index}
                                                    className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[var(--card)]"
                                                >
                                                    <item.icon size={16} />
                                                    <span className="text-sm">
                                                        {item.label}
                                                    </span>
                                                </div>
                                            ))}
                                        <p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">
                                            General planning checklist only. These features are not verified amenities of any specific hotel.
                                        </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* AI CARD */}
                            <div className="gth-glass border border-[var(--border)] rounded-3xl p-5">
                                <div className="flex items-center gap-2">
                                    <Brain size={18} />
                                    <span className="text-sm font-bold">
                                        GTH PRO Hotel Explorer
                                    </span>
                                </div>

                                <h4 className="mt-4 text-xl font-black leading-tight">
                                    Independent stay discovery
                                </h4>

                                <div className="mt-4 flex items-center gap-2 text-[var(--gold)]">
                                    <TrendingUp size={16} />
                                    <span className="text-sm">
                                        Source-backed hotel profiles, not invented room inventory
                                    </span>
                                </div>

                                <p className="mt-5 text-xs text-[var(--text-soft)]">
                                    Explore each GTH PRO property detail first. Confirm availability, taxes and policies only with the hotel or an authorized booking provider.
                                </p>
                            </div>
                        </div>
                    </aside>

                    {/* ========================================================================= */}
                    {/* RIGHT CONTENT */}
                    {/* ========================================================================= */}

                    <main id="hotel-results" className="min-w-0 scroll-mt-24">
                        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
                            <button type="button" aria-controls="hotel-filter-panel" aria-expanded={mobileFiltersOpen}
                              onClick={()=>setMobileFiltersOpen(true)}
                              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-semibold">
                              <Filter size={16} aria-hidden="true"/> Filter hotels
                              {category&&<span className="text-xs text-[var(--text-soft)]">· {(category||"").replaceAll("_"," ")}</span>}
                            </button>
                            <span className="text-xs text-[var(--text-soft)]">Source-backed listings</span>
                        </div>
                        <section aria-label="Hotel research and booking journey" className="mb-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
                            <h2 className="text-base font-semibold">Choose a hotel, then view its details</h2>
                            <p className="mt-2 text-xs leading-6 text-[var(--text-soft)]">Explore exact property details on GTH PRO first. Book Now is provided inside the detail page only when that hotel has an approved partner booking link. No second generic supplier search.</p>
                        </section>
                        {/* TOP STATS */}
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                            <div>
                                <h2 className="text-xl md:text-2xl font-black">
                                    {loading ? "Searching mapped hotel records…" : error ? "Directory unavailable" : total.toLocaleString()+" "+selectedType+" matching"}
                                    
                                </h2>

                                <p className="text-sm text-[var(--text-soft)] mt-1">
                                    {loading ? "Checking mapped records, not room inventory" : error ? "Source request failed; room availability is unaffected" : "Showing "+hotels.length.toLocaleString()+" of "+total.toLocaleString()+" · "+(requestedDestination || requestedCity || requestedCountry || "Worldwide")+" · Page "+page}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--border)] rounded-2xl px-4 py-3">
                                <Radar size={16} />
                                <span className="text-xs">
                                    Up to 24 genuine records per page
                                </span>
                            </div>
                        </div>

                        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                            <label className="flex items-center gap-2 text-sm">
                              <span className="font-semibold">Sort</span>
                              <select aria-label="Sort hotel listings" value={sort}
                                onChange={e=>setSort(e.target.value as "name_asc"|"name_desc")}
                                className="min-h-9 bg-transparent text-[var(--text)]">
                                <option value="name_asc">Hotel name A–Z</option>
                                <option value="name_desc">Hotel name Z–A</option>
                              </select>
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                              <span className="font-semibold">Listing source</span>
                              <select aria-label="Hotel source" value={sourceFilter}
                                onChange={e=>setSourceFilter(e.target.value as "all"|"partner"|"directory")}
                                className="min-h-9 bg-transparent text-[var(--text)]">
                                <option value="all">All public listings</option>
                                <option value="partner">Approved booking partners</option>
                                <option value="directory">OSM hotel directory</option>
                              </select>
                            </label>
                            <span className="text-xs text-[var(--text-soft)]">Real source records · Prices, reviews and availability require supplier verification</span>
                        </div>
                        <p className="mb-4 text-xs leading-6 text-[var(--text-soft)]">Original hotel photos are shown when supported by the property source. Missing images have an explicit neutral state; unrelated stock photos are not used.</p>
                        {/* HOTEL CARDS */}
                        {loading && <p role="status" className="gth-glass rounded-2xl p-6">Loading hotel listings...</p>}
                        {error && <div role="alert" className="gth-glass rounded-2xl border border-[var(--border)] p-6">
                            <p className="text-sm">{error}</p>
                            <button type="button" onClick={()=>setRetryCount(n=>n+1)}
                              className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-semibold">
                              Retry hotel search
                            </button>
                            <Link className="gth-btn-gold mt-3 inline-flex min-h-11 items-center rounded-xl px-4 text-sm sm:ml-3" href={directoryBookingHref}>{exactDirectoryBooking?"Find bookable hotels instead":"Open worldwide booking search"}</Link>
                          </div>}
                        {!loading && !error && hotels.length === 0 && (
                            <div role="status" className="gth-glass rounded-2xl p-6">
                              <p>No matching OSM directory records for this filter. Bookable hotels may still be available.</p>
                              <Link href={directoryBookingHref}
                                className="gth-btn-gold mt-3 inline-flex min-h-11 items-center rounded-xl px-4 text-sm">{exactDirectoryBooking?"Find bookable stays in "+requestedCity:"Open worldwide booking search"}</Link>
                            </div>
                        )}
                        <div className="space-y-4" aria-label="Hotel listing results">
                            {hotels.map((hotel) => (
                                <article key={hotel.id}
                                  className="group gth-glass overflow-hidden rounded-2xl border border-[var(--border)] transition-shadow hover:shadow-lg">
                                    <div className="flex min-w-0 flex-row">
                                        <div className="relative min-h-44 w-28 shrink-0 bg-[var(--bg-soft)] sm:w-40 md:h-auto md:w-52 xl:w-56 2xl:w-60">
                                            <a className="block h-full w-full" href={hotel.booking_ready?"/hotels/partner/"+encodeURIComponent(String(hotel.id)):"/hotels/stay/"+encodeURIComponent(String(hotel.id))+staySuffix} rel={hotel.booking_ready?"sponsored":undefined} aria-label={hotel.booking_ready?"Open exact verified booking partner for "+hotel.name:"View hotel details for "+hotel.name}><HotelPropertyImage src={hotel.image} name={hotel.name}
                                              className="h-full min-h-44 w-full object-cover md:min-h-52"
                                              placeholderClassName="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 text-center text-[var(--text-soft)] md:min-h-52"/></a>
                                            {hotel.image_attribution&&<div className="absolute bottom-2 left-2 right-2 rounded-lg bg-[var(--card)] px-2 py-1 text-[10px] leading-4">
                                                <a href={hotel.image_attribution.commons_page} target="_blank" rel="noopener noreferrer nofollow" className="underline">{hotel.image_attribution.author} · Wikimedia Commons</a>
                                                {" · "}<a href={hotel.image_attribution.license_url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{hotel.image_attribution.license}</a>
                                            </div>}
                                        </div>
                                        <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-5 xl:flex-row xl:gap-4">
                                            <div className="min-w-0 flex-1">
                                                <span className="inline-flex rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-semibold capitalize">
                                                    {(hotel.category||"hotel").replaceAll("_"," ")}
                                                </span>
                                                <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug text-[var(--text)] md:text-xl"><a href={hotel.booking_ready?"/hotels/partner/"+encodeURIComponent(String(hotel.id)):"/hotels/stay/"+encodeURIComponent(String(hotel.id))+staySuffix} rel={hotel.booking_ready?"sponsored":undefined} className="hover:underline focus-visible:underline">{hotel.name}</a></h3>
                                                <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--text-soft)]">
                                                    <MapPin size={14} className="shrink-0" aria-hidden="true"/>
                                                    <span className="min-w-0 line-clamp-1">{hotel.city}{hotel.country?", "+hotel.country:""}</span>
                                                </p>
                                                <p className="mt-2 text-xs text-[var(--text-soft)]">
                                                    {hotel.source||"Property directory"} · {hotel.booking_ready ? "Exact hotel booking on details" : "Directory listing"}
                                                </p>
                                                <p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">Rates, room availability, star grade and reviews are not independently verified.</p>
                                            </div>
                                            <div className="flex w-full shrink-0 flex-col justify-end gap-2 border-t border-[var(--border)] pt-3 xl:w-48 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
                                                <span className="text-xs font-semibold text-[var(--text-soft)]">Price on provider</span>
                                                <a href={hotel.booking_ready?"/hotels/partner/"+encodeURIComponent(String(hotel.id)):"/hotels/stay/"+encodeURIComponent(String(hotel.id))+staySuffix}
                                                  className="gth-btn-gold inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold">
                                                    {hotel.booking_ready?"Open exact hotel on partner":"View hotel details"} <ChevronRight size={15} aria-hidden="true"/>
                                                </a>
                                                {!hotel.booking_ready && <button type="button" onClick={()=>{chooseHotelMode("booking");window.scrollTo({top:0,behavior:"smooth"});}}
                                                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-semibold">
                                                    Search bookable stays <ChevronRight size={14} aria-hidden="true"/>
                                                  </button>}
                                                 <p className="text-[11px] leading-4 text-[var(--text-soft)]">{hotel.booking_ready ? "Exact booking partner available in hotel details." : "This OSM record has no verified exact-hotel booking link. Search available stays separately."}</p>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                        {hasMore && !loading && (
                            <button type="button" disabled={loadingMore} onClick={() => void loadMoreHotels()}
                                className="gth-btn-gold mt-6 rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60">
                                {loadingMore ? "Loading next page…" : "Load next "+selectedType.toLowerCase()+" · "+hotels.length.toLocaleString()+" of "+total.toLocaleString()}
                            </button>
                        )}
                    </main>
                </div>
            </section>
            </>}
            {hotelMode === "directory" && <HotelsDiscoveryPlacement currency={currency} showNearby={false} showOffers={false} />}
        </div>
    );
}

// ============================================================================
// WRAPPER
// ============================================================================

export default function HotelsPage() {
    return (
        <Suspense
            fallback={
                // Searchable, source-honest initial HTML while the client-side
                // hotel catalog hydrates. No fake hotel cards, prices or reviews.
                <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
                    <section className="border-b border-[var(--border)] bg-[var(--card)]" data-travel-hero="true">
                        <div className="mx-auto max-w-7xl px-4 pt-2 pb-2 sm:px-6 md:py-20">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)]">
                                GTH PRO · Global stays
                            </p>
                            <h1 className="gth-hotel-title mt-4 max-w-4xl font-bold leading-tight">
                                Discover Hotels Around the World
                            </h1>
                            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--text-soft)] sm:text-base">
                                Find source-attributed stays by destination. Verify room availability,
                                taxes, cancellation rules and final prices with the booking partner.
                            </p>
                            <form action="/hotels" method="GET" role="search" data-hotel-search-intent="supplier-booking"
                                className="mt-7 flex max-w-3xl flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 sm:flex-row sm:items-end">
                                <div className="min-w-0 flex-1">
                                    <label htmlFor="hotel-first-render-city" className="mb-2 block text-xs font-semibold">
                                        City or destination
                                    </label>
                                    <input type="hidden" name="view" value="booking"/>
                                    <input id="hotel-first-render-city" name="city" maxLength={80}
                                        placeholder="e.g. Mumbai, Dubai, London"
                                        className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm text-[var(--text)] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--gold)]" />
                                </div>
                                <button type="submit"
                                    className="gth-btn-gold inline-flex min-h-12 items-center justify-center rounded-xl px-6 text-sm font-semibold">
                                    Find hotels
                                </button>
                            </form>
                        </div>
                    </section>
      <TravelSectionNav />
                    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-label="Hotel catalog loading">
                        <p role="status" className="text-sm text-[var(--text-soft)]">
                            Preparing available hotel listings…
                        </p>
                        <div aria-hidden="true" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {[0, 1, 2].map((item) => (
                                <div key={item} className="h-40 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--card)]" />
                            ))}
                        </div>
                    </section>
                </main>
            }
        >
            <HotelsContent />
        </Suspense>
    );
}
