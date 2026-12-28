import ServiceShortcuts from "@/components/home/ServiceShortcuts";
import {APP_HOME_MEDIA} from "@/lib/media/appMedia";
import MediaCredits from "@/components/media/MediaCredits";
import AppExperienceProvider from "@/components/mobile/AppExperienceProvider";
import AppContinueStrip from "@/components/mobile/AppContinuation";
import AppMissionRestore from "@/components/mobile/AppMissionRestore";
import {appHomeAudience} from "@/lib/mobile/home-audience";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import AppHomeHero from "@/components/mobile/AppHomeHero";
import AppDestinationRail from "@/components/mobile/AppDestinationRail";
import {MarketplaceServices} from "@/components/mobile/LuxuryMarketplace";
import type {Metadata} from "next";
import {Suspense} from "react";
import Link from "next/link";
import {ArrowUpRight,Bookmark} from "lucide-react";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import MobileAppDashboard from "@/components/mobile/MobileAppDashboard";
import AppInstall from "@/components/mobile/AppInstall";
import AppTravelOptions from "@/components/mobile/AppTravelOptions";
import AppPartnerPromotions from "@/components/mobile/AppPartnerPromotions";
import AppResearchQuickAccess from "@/components/mobile/AppResearchQuickAccess";
import MobileSupplierShowcase from "@/components/mobile/MobileSupplierShowcase";

export const dynamic="force-dynamic";
export const metadata:Metadata={
 title:"GTH PRO Home | Global Technical Hub",
 description:"GTH PRO Home: travel, hotel bookings, original tours and activities, real estate, tenders, tickets and your private Research Desk.",
 robots:{index:false,follow:false},
 appleWebApp:{capable:true,title:"GTH PRO",statusBarStyle:"default"},
};

/** GTH PRO · Global Technical Hub. One installed Home, existing search and supplier engines, one global design system. */
export default async function MobileAppHome({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const query=await searchParams,area=await appHomeAudience(query);
 return <AppExperienceProvider area={area} countries={HOTEL_COUNTRIES}><main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(7rem+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  <AppMissionRestore key={area.country+area.city+String(query.mission||"")} purpose={typeof query.mission==="string"?query.mission:undefined}/>
  <AppContinueStrip/>
  <AppHomeHero/>
  <div className="gth-app-home-sheet mx-auto w-full max-w-6xl space-y-2 rounded-t-3xl bg-[var(--bg)] pt-2">
   <ServiceShortcuts/>
   <MarketplaceServices/>
   <AppPartnerPromotions/>
   <div className="px-4"><Suspense fallback={<section role="status" aria-label="Loading city previews" className="py-3"><span className="sr-only">Loading city previews…</span><div className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--card)] motion-safe:animate-pulse"/><div className="mt-3 grid grid-cols-2 gap-3"><div className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--card)] motion-safe:animate-pulse"/><div className="h-40 rounded-2xl border border-[var(--border)] bg-[var(--card)] motion-safe:animate-pulse"/></div></section>}><AppDestinationRail area={area}/></Suspense></div>
   <div className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">
    <nav aria-label="GTH PRO Home and Research Desk shortcuts" className="gth-app-home-shortcuts grid grid-cols-2 gap-2 rounded-2xl p-1">
     <Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 px-2 text-xs font-semibold">Explore All Services <ArrowUpRight size={14} aria-hidden="true"/></Link>
     <Link href="/app/board" prefetch={false} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 px-2 text-xs font-semibold"><Bookmark size={14} aria-hidden="true"/> My Research Desk</Link>
    </nav>
   </div>
   <AppResearchQuickAccess/>
   <Suspense fallback={<p role="status" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">Loading hotel and experience cards…</p>}><MobileSupplierShowcase area={area} filters={{currency:query.currency,maxPrice:query.maxPrice}}/></Suspense>
   <section aria-label="Personal favourites and app tools" className="mx-auto max-w-7xl"><MobileAppDashboard mode="tools" compactHome/></section>
   <AppTravelOptions/>
   <section aria-label="Install GTH PRO on your device" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3"><AppInstall/></section>
   <footer className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3"><MediaCredits selections={[APP_HOME_MEDIA]}/><a href="/" className="inline-flex min-h-11 items-center text-xs underline">Website homepage</a></footer>
  </div>
 </main></AppExperienceProvider>;
}
