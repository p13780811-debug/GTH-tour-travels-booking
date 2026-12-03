import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import {MarketplaceHero} from "@/components/mobile/LuxuryMarketplace";
import type {Metadata} from "next";
import Link from "next/link";
import {Suspense} from "react";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import AppHotelBooking from "@/components/mobile/AppHotelBooking";
import AppHotelDiscovery from "@/components/mobile/AppHotelDiscovery";
import MobileAppSection from "../[section]/page";
export const metadata:Metadata={title:"Hotels | GTH PRO App"};
export const dynamic="force-dynamic";
type Query=Record<string,string|string[]|undefined>;
export default async function AppHotels({searchParams}:{searchParams:Promise<Query>}){
 const query=await searchParams;
 // Local hotel guides are separate from supplier rate search. Query text,
 // city and dates never implicitly switch the app into local directory mode.
 const directory=query.directory==="1"||query.view==="directory";
 if(directory)return <MobileAppSection params={Promise.resolve({section:"hotels"})} searchParams={Promise.resolve(query)}/>;
 const rawCity=typeof query.city==="string"?query.city:typeof query.destination==="string"?query.destination:"";
 const bookingCity=/^[\p{L}\p{M}\s.'-]{2,80}$/u.test(rawCity.trim())?rawCity.trim():"";
 const rawName=typeof query.name==="string"?query.name:"";
 const bookingName=/^[\p{L}\p{M}\p{N}\s.'&-]{2,80}$/u.test(rawName.trim())?rawName.trim():"";
 return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
  <MobileAppHeader/>
  <MarketplaceHero compact title="Hotels & Stays" subtitle="Your next exceptional stay starts here." image={LUXURY_VISUALS.hotels}/>
  <div className="mx-auto w-full max-w-7xl pt-3">
   <h1 className="sr-only">Hotels</h1>
   <nav className="gth-app-section-links mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2" aria-label="Plan your stay"><Link className="gth-btn inline-flex min-h-11 shrink-0 items-center px-3 text-xs" href="/app/hotels" aria-current="page">Find a stay</Link><Link className="gth-glass inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-xs" href="/app/services/tickets">Match passes</Link><Link className="gth-glass inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-xs" href="/app/flights">Flights</Link><Link className="gth-glass inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-xs" href="/app/packages">Build a package</Link></nav>
   {(bookingCity||bookingName)&&<p role="status" className="mx-4 mb-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm leading-6 text-[var(--text-soft)] sm:mx-6">
     {bookingCity?<>Search <strong className="text-[var(--text)]">{bookingCity}</strong> using the GTH Worldwide Stays booking search below.</>:
       <>Use the GTH Worldwide Stays booking search below.</>}
     {bookingName&&<> Requested hotel: <strong className="text-[var(--text)]">{bookingName}</strong>. Confirm its actual name and location in supplier results.</>}
     Select the supplier&apos;s city suggestion and your stay dates; its White Label will display matching live hotel options.
     We do not invent a Place ID or show local directory records as rooms.
   </p>}
   <Suspense fallback={<p role="status">Loading hotel search…</p>}><AppHotelBooking/></Suspense>
   {!bookingCity&&!bookingName&&!query.checkin&&!query.hotelId&&<Suspense fallback={null}><AppHotelDiscovery/></Suspense>}
   <Link href="/app/hotels?directory=1" className="mx-4 my-4 inline-flex min-h-11 items-center text-sm underline sm:mx-6">Explore separate non-bookable hotel directory</Link>
  </div>
 </main>;
}
