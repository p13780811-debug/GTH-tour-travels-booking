"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Building2,BusFront,Compass,Hotel,Plane,Route,Ship,Ticket,TrainFront,BriefcaseBusiness} from "lucide-react";
const categories=[
 {href:"/transport",label:"Transport",Icon:Route},
 {href:"/travel",label:"Travel",Icon:Compass},
 {href:"/hotels",label:"Hotels",Icon:Hotel},
 {href:"/flights",label:"Flights",Icon:Plane},
 {href:"/train",label:"Trains",Icon:TrainFront},
 {href:"/bus",label:"Buses",Icon:BusFront},
 {href:"/ferry",label:"Ferries",Icon:Ship},
 {href:"/real-estate",label:"Real Estate",Icon:Building2},
 {href:"/tender",label:"Tenders",Icon:BriefcaseBusiness},
 {href:"/tickets",label:"Tickets",Icon:Ticket},
] as const;
/** Independent public navigation; the approved primary Navbar is untouched. */
export default function GlobalCategoryNavigation(){
 const pathname=usePathname()||"";
 return <section aria-label="Explore GTH PRO services" className="w-full min-w-0 border-b border-[var(--border)] bg-[var(--card)] text-[var(--text)]">
  <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center gap-3 px-3 py-2 sm:px-6">
   <span className="hidden shrink-0 text-xs font-semibold text-[var(--text-soft)] lg:block">Explore services</span>
   <nav aria-label="Global service categories" data-gth-global-category-navigation="true" className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain scrollbar-hide lg:overflow-visible">
    <div className="flex w-max min-w-full items-center gap-1.5 lg:w-full lg:flex-wrap">
     {categories.map(({href,label,Icon})=>{
      const active=pathname===href||pathname.startsWith(href+"/");
      return <Link key={href} href={href} prefetch={false} aria-current={active?"page":undefined} className={"inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[var(--gold)] "+(active?"border-[var(--gold)] bg-[var(--bg)] text-[var(--text)]":"border-transparent text-[var(--text-soft)] hover:border-[var(--border)] hover:text-[var(--text)]")}><Icon size={16} aria-hidden="true"/>{label}</Link>;
     })}
    </div>
   </nav>
  </div>
 </section>;
}
