import AppText from "@/components/mobile/AppText";
import {AppDestinationRail,MarketplaceServices} from "@/components/mobile/LuxuryMarketplace";
import type {Metadata} from "next";
import {Suspense} from "react";
import Link from "next/link";
import {ArrowUpRight,Bookmark} from "lucide-react";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import MobileAppDashboard from "@/components/mobile/MobileAppDashboard";
import AppInstall from "@/components/mobile/AppInstall";
import AppResearchQuickAccess from "@/components/mobile/AppResearchQuickAccess";
import EcosystemUnifiedSearch from "@/app/mega-aggregator/EcosystemUnifiedSearch";
import MobileSupplierShowcase from "@/components/mobile/MobileSupplierShowcase";

export const dynamic="force-dynamic";
export const metadata:Metadata={
 title:"GTH PRO Home | Global Technical Hub",
 description:"GTH PRO Home: travel, hotel bookings, original tours and activities, real estate, tenders, tickets and your private Research Desk.",
 robots:{index:false,follow:false},
 appleWebApp:{capable:true,title:"GTH PRO",statusBarStyle:"default"},
};

/** GTH PRO · Global Technical Hub. One installed Home, existing search and supplier engines, one global design system. */
export default function MobileAppHome(){
 return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  <header className="gth-app-home-hero mx-auto w-full max-w-6xl bg-[var(--card)] px-4 pb-3 pt-2">
   <h1 aria-label="GTH PRO Home" className="mb-3 font-heading text-lg! font-semibold! leading-tight!"><AppText id="homeHub"/></h1>
   <EcosystemUnifiedSearch appHome/>
   <AppDestinationRail/>
  </header>
  <div className="gth-app-home-sheet mx-auto w-full max-w-6xl rounded-t-3xl bg-[var(--bg)]">
   <MarketplaceServices/>
   <div className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">
    <nav aria-label="GTH PRO Home and Research Desk shortcuts" className="gth-app-home-shortcuts grid grid-cols-2 gap-2 rounded-2xl p-1">
     <Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 px-2 text-xs font-semibold">Explore All Services <ArrowUpRight size={14} aria-hidden="true"/></Link>
     <Link href="/app/board" prefetch={false} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 px-2 text-xs font-semibold"><Bookmark size={14} aria-hidden="true"/> My Research Desk</Link>
    </nav>
   </div>
   <AppResearchQuickAccess/>
   <Suspense fallback={<p role="status" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">Loading hotel and experience cards…</p>}><MobileSupplierShowcase/></Suspense>
   <section aria-label="Personal favourites and app tools" className="mx-auto max-w-7xl"><MobileAppDashboard mode="tools" compactHome/></section>
   <section aria-label="Install GTH PRO on your device" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3"><AppInstall/></section>
   <footer className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3"><a href="/" className="inline-flex min-h-11 items-center text-xs underline">Website homepage</a></footer>
  </div>
 </main>;
}
