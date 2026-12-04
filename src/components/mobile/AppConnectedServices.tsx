import AppText from "./AppText";
import Link from "next/link";
import {ArrowUpRight,Bookmark,BriefcaseBusiness,Building2,Compass,Globe2,Hotel,Plane,Route,Ticket} from "lucide-react";

const connections=[
 {href:"/app/hotels",title:"Hotels & stays",text:"hotels",Icon:Hotel},
 {href:"/app/flights",title:"Flights",text:"flights",Icon:Plane},
 {href:"/app/services/activities",title:"Experiences",text:"experiences",Icon:Compass},
 {href:"/app/packages",title:"Build a trip",text:"packages",Icon:Globe2},
 {href:"/app/property",title:"Real Estate",text:"property",Icon:Building2},
 {href:"/app/tenders",title:"Tenders",text:"tenders",Icon:BriefcaseBusiness},
 {href:"/app/services/tickets",title:"Tickets & events",text:"tickets",Icon:Ticket},
 {href:"/app/services/transfers",title:"Transport",text:"transport",Icon:Route},
 {href:"/app/destinations",title:"Destinations",text:"destinations",Icon:Globe2},
 {href:"/app/board",title:"Research Desk",text:"research",Icon:Bookmark},
] as const;

/** One shared connection layer on every PWA route. Navigation only: no API,
 * duplicate catalogue, background prefetch or supplier booking side effect.
 */
export default function AppConnectedServices(){
 return <footer className="gth-app-connections mx-auto max-w-6xl border-t border-[var(--border)] px-4 pt-4 pb-[calc(90px+env(safe-area-inset-bottom))]" aria-labelledby="app-connections-title">
  <div className="gth-app-section-heading mb-2 flex min-h-10 items-center justify-between gap-2"><h2 id="app-connections-title" className="text-base! font-semibold!"><AppText id="continue"/></h2><Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 items-center gap-1 text-xs"><AppText id="allServices"/> <ArrowUpRight size={14} aria-hidden="true"/></Link></div>
  <nav aria-label="Connected GTH PRO services" className="gth-app-connections-grid grid grid-cols-2 gap-2 sm:grid-cols-5">
   {connections.map(({href,text,Icon})=><Link key={href} href={href} prefetch={false} className="gth-glass inline-flex min-h-12 min-w-0 items-center gap-2 rounded-xl p-3 text-xs"><Icon size={17} strokeWidth={1.7} aria-hidden="true"/><span><AppText id={text}/></span><ArrowUpRight className="ml-auto shrink-0" size={13} aria-hidden="true"/></Link>)}
  </nav>
  <Link className="gth-app-return-home mt-3 inline-flex min-h-11 items-center text-xs text-[var(--text-soft)]" href="/app" prefetch={false}><AppText id="backHome"/></Link>
 </footer>;
}
