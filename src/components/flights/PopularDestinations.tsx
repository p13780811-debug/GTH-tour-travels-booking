import Image from "next/image";
import Link from "next/link";
import {flightDestinations} from "@/data/flight/destinations";
import type {MediaResolverSession} from "@/lib/media/mediaFactory";
import {comparisonPath,type ComparisonSurface} from "@/lib/flights/partner-comparison";

export default function PopularDestinations({surface,origin,exclude,session}:{session:MediaResolverSession;surface:ComparisonSurface;origin:string;exclude?:string}){
 const from=/^[A-Z]{3}$/.test(origin)?origin:"CCU";
 return <section aria-label="Explore flight destinations" className="mt-8 min-w-0">
  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
   <h2 className="text-xl font-bold">Get inspired for your next trip</h2>
   <Link href="/destinations" className="text-sm font-semibold underline">All destinations</Link>
  </div>
  <div className="flex snap-x gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-2">
   {flightDestinations.map(({destination,name,image})=>{
    if(destination===from||destination===exclude)return null;
    const photo=session.claimExisting("flight:city:"+destination,[image]);
    if(!photo)return null;
    const query=new URLSearchParams({origin:from,destination});
    return <Link key={destination} prefetch={false} href={comparisonPath(surface)+"?"+query}
     aria-label={"Search flights from "+from+" to "+name}
     className="gth-glass group w-48 shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--border)] hover:border-[var(--gold)] md:w-60">
     <div className="relative aspect-video overflow-hidden">
      <Image src={photo} alt="" fill unoptimized className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"/>
     </div>
     <div className="flex items-center justify-between gap-2 p-3 text-sm font-bold">{name}<span className="text-xs text-[var(--text-soft)]">{from} → {destination}</span></div>
    </Link>;
   })}
  </div>
 </section>;
}
