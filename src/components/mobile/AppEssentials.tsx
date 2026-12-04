"use client";
import Link from "next/link";
import {ArrowRight,Hotel,Plane,Building2,BriefcaseBusiness,Compass,Ticket,Globe2,Route,LockKeyhole,ShieldCheck} from "lucide-react";
import AppText from "./AppText";
import {useAppExperience} from "./AppExperienceProvider";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";
const core=[{text:"hotels",hint:"findStay",path:"/app/hotels",Icon:Hotel},{text:"flights",hint:"findFlight",path:"/app/flights",Icon:Plane},{text:"property",hint:"findHome",path:"/app/property",Icon:Building2},{text:"tenders",hint:"findTender",path:"/app/tenders",Icon:BriefcaseBusiness}] as const;
const more=[{text:"experiences",path:"/app/services/tours",Icon:Compass},{text:"tickets",path:"/app/services/tickets",Icon:Ticket},{text:"packages",path:"/app/packages",Icon:Globe2},{text:"transport",path:"/app/services/transfers",Icon:Route}] as const;
export default function AppEssentials(){
 const area=useAppExperience()?.area;
 const href=(path:string)=>{
  const params=new URLSearchParams();
  if(area?.country&&["/app/hotels","/app/tenders","/app/packages"].includes(path))params.set("country",area.country);
  if(area?.city){if(["/app/hotels","/app/property","/app/packages"].includes(path))params.set("city",area.city);if(path.startsWith("/app/services/"))params.set("q",area.city);}
  return path+(params.size?"?"+params:"");
 };
 return <section data-marketplace-services="true" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-2" aria-label="Explore the marketplace">
  <div className="mb-2 flex min-h-10 items-center justify-between gap-2"><h2 className="text-base! font-semibold! leading-tight!"><AppText id="essentials"/></h2><Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="all"/><ArrowRight size={14} aria-hidden="true"/></Link></div>
  <div className="grid auto-rows-[4rem] grid-cols-2 gap-2 sm:grid-cols-4">{core.map(({text,hint,path,Icon})=><Link key={path} href={href(path)} prefetch={false} className="gth-app-service flex h-16 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-soft)] text-[var(--gold)]"><Icon size={19} strokeWidth={1.6} aria-hidden="true"/></span><span className="min-w-0"><strong className="block whitespace-nowrap text-xs font-semibold"><AppText id={text}/></strong><small className="mt-1 block whitespace-nowrap text-[10px] leading-4 text-[var(--text-soft)]"><AppText id={hint}/></small></span></Link>)}</div>
  <div data-app-trust className="mt-3 grid grid-cols-3 gap-2 pb-3 text-[9px] text-[var(--text-soft)] min-[360px]:text-[10px]"><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><LockKeyhole size={11} className="shrink-0" aria-hidden="true"/>Private research</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><ShieldCheck size={11} className="shrink-0" aria-hidden="true"/>Secure handoffs</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><Globe2 size={11} className="shrink-0" aria-hidden="true"/>Global discovery</span></div>
  <div role="navigation" className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="More travel services">{more.map(({text,path,Icon})=><Link key={path} href={href(path)} prefetch={false} className={APP_QUIET_PILL+" inline-flex min-h-11 min-w-0 shrink-0 basis-[calc((100%_-_0.5rem)/2)] snap-start items-center justify-center gap-2 px-2 text-xs font-semibold whitespace-nowrap sm:basis-auto"}><Icon size={15} className="shrink-0" aria-hidden="true"/><AppText id={text}/></Link>)}</div>
 </section>;
}
