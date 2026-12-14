"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Plane,Hotel,TrainFront,BusFront,CarFront,Ship,Route} from "lucide-react";
const links=[["/transport","All transport",Route],["/flights","Flights",Plane],["/hotels","Hotels",Hotel],["/train","Trains",TrainFront],["/bus","Buses",BusFront],["/cars","Car rentals",CarFront],["/ferry","Ferries",Ship],["/transfers","Transfers",Route]] as const;
export default function GroundTravelNav(){
 const path=usePathname();
 return <nav aria-label="Connected travel search" className="flex min-w-0 flex-wrap gap-2 py-3">
  {links.map(([href,label,Icon])=>{const active=path===href||path==="/app"+href;return <Link key={href} href={path?.startsWith("/app/")&&(href==="/train"||href==="/flights"||href==="/hotels")?"/app"+href:href} aria-current={active?"page":undefined} className={active?"gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold":"inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--text)]"}><Icon size={16} aria-hidden="true"/>{label}</Link>;})}
 </nav>;
}
