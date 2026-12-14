import Image from "next/image";
import Link from "next/link";
import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import {TicketSearchPanel} from "@/components/mobile/LuxuryMarketplace";
const categories=[["Sports","/tickets/sports"],["Concerts","/tickets/concerts"],["Stadiums","/stadiums"]] as const;
export default function TicketsHero(){
 return <section aria-label="Tickets and events" className="mx-auto w-full min-w-0 max-w-7xl px-3 pt-3 sm:px-6 sm:pt-6">
  <div className="gth-glass min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)]">
   <div className="px-4 pt-5 text-center sm:px-6 sm:pt-7">
    <p className="text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">GTH PRO · Tickets &amp; events</p>
    <p className="mt-2 text-3xl font-bold leading-tight text-[var(--text)] sm:text-5xl">Make every moment an event.</p>
    <p className="mt-2 text-sm text-[var(--text-soft)]">Sports, concerts, theatre and experiences, worldwide.</p>
    <nav aria-label="Explore event categories" className="mx-auto my-4 grid max-w-xl grid-cols-3 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1.5">
     {categories.map(([label,href])=><Link prefetch={false} key={href} href={href} className="gth-btn inline-flex min-h-11 min-w-0 items-center justify-center rounded-xl px-2 text-xs font-semibold sm:text-sm">{label}</Link>)}
    </nav>
   </div>
   <div className="relative mx-3 aspect-[16/9] max-h-[300px] overflow-hidden rounded-2xl sm:aspect-[21/9]"><Image src={LUXURY_VISUALS.tickets} alt="Stadium atmosphere and live event inspiration" fill unoptimized sizes="(max-width:768px) 100vw, 1200px" className="object-cover"/></div>
   <p className="px-4 pt-2 text-center text-xs text-[var(--text-soft)]">Event inspiration</p>
   <div className="m-3 min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 sm:m-6 sm:p-5"><TicketSearchPanel/></div>
  </div>
 </section>;
}
