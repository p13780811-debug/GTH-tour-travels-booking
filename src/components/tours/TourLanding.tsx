import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {Suspense} from "react";
import Image from "next/image";
import scroll from "@/components/travel/TravelScroll.module.css";
import Link from "next/link";
import SupplierTourCatalog from "./SupplierTourCatalog";
import ReviewedPartnerCatalog from "./ReviewedPartnerCatalog";
import TourSearchHero from "./TourSearchHero";
import ToursExplorer from "./ToursExplorer";
import TourAffiliateMarketplace from "./TourAffiliateMarketplace";
import {EMPTY_TOUR_SEARCH,EXPERIENCE_MODES,parseTourFilters,tourDiscoveryHref,type ExperiencePath} from "@/lib/tours/discovery";
const destinations=[{city:"Mumbai",image:"/images/cities/mumbai.jpg"},{city:"Agra",image:"/images/cities/agra.jpg"},{city:"Jaipur",image:"/images/cities/jaipur.jpg"},{city:"Dubai",image:"/images/cities/dubai.jpg"},{city:"London",image:"/images/cities/london.jpg"},{city:"Tokyo",image:"/images/cities/tokyo.jpg"},{city:"Bali",image:"/images/cities/bali.jpg"}];
export default async function TourLanding({searchParams,basePath}:{searchParams:Promise<Record<string,unknown>>;basePath:ExperiencePath}){
 const raw=await searchParams,parsed=parseTourFilters(raw),filters=parsed.ok?parsed.filters:EMPTY_TOUR_SEARCH;
 const mediaSession=createMediaResolverSession();
 const inspiration=destinations.map(item=>({...item,image:mediaSession.claimExisting("tour:inspiration:"+item.city,[item.image])}));
 const heroImages=destinations.filter(item=>["Dubai","London","Tokyo"].includes(item.city)).flatMap(item=>{const image=mediaSession.claimExisting("tour:hero:"+item.city,[item.image]);return image?[{city:item.city,image}]:[];});
 return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
  <TourSearchHero basePath={basePath} filters={filters} heroImages={heroImages}/>
  {!parsed.ok&&<p role="alert" className="mx-auto max-w-7xl px-4 py-4 text-sm sm:px-6">{parsed.error} <Link href={basePath} className="underline">Reset search</Link></p>}
  <section aria-label={EXPERIENCE_MODES[basePath].label+" destination inspiration"} className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
   <h2 className="text-base font-semibold">Where would you like to explore?</h2>
   <div className={"mt-3 flex gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-2 "+scroll.strip}>
    {inspiration.map(item=><Link key={item.city} href={tourDiscoveryHref(basePath,filters,"rail",{city:item.city,page:1})} className="flex min-h-16 shrink-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] pr-4 text-sm font-semibold">{item.image?<span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-l-xl"><Image src={item.image} alt="" fill sizes="64px" className="object-cover"/></span>:<span className="w-1" aria-hidden="true"/>}{item.city}</Link>)}
   </div>
  </section>
  <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6"><Link href="/travel/deals" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm font-semibold text-[var(--gold)]">Browse current travel deals and provider offers</Link></div>
  <PartnerSpotlight placement={basePath === "/tours" ? "tours" : "activities"} mediaSession={mediaSession}/>
  <div id="discover" className="scroll-mt-24">
   {parsed.ok&&<Suspense fallback={<p role="status" className="mx-auto max-w-7xl px-4 py-4 text-xs text-[var(--text-soft)]">Loading original supplier tours and photos…</p>}><SupplierTourCatalog search={filters} basePath={basePath} mediaSession={mediaSession}/></Suspense>}
   {parsed.ok&&<ReviewedPartnerCatalog search={filters} basePath={basePath} mediaSession={mediaSession}/>}
   <TourAffiliateMarketplace search={filters} basePath={basePath} mediaSession={mediaSession}/>
   <Suspense fallback={<p role="status" className="mx-auto max-w-7xl px-4 py-6 text-sm text-[var(--text-soft)] sm:px-6">Loading source-backed listings. Search and booking partners above are ready to use.</p>}>
    <ToursExplorer searchParams={Promise.resolve(raw)} basePath={basePath} mediaSession={mediaSession}/>
   </Suspense>
  </div>
 </main>;
}
