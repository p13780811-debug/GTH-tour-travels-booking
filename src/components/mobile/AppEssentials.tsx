"use client";
import Link from "next/link";
import {ArrowRight,Hotel,Plane,Building2,BriefcaseBusiness,Compass,Sparkles,Ticket,Globe2,Route,LockKeyhole,ShieldCheck} from "lucide-react";
import AppText from "./AppText";
import useAppDisplay from "./useAppDisplay";
import {useAppExperience} from "./AppExperienceProvider";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";
const primary=[
 {text:"flights",path:"/app/flights",Icon:Plane},
 {text:"hotels",path:"/app/hotels",Icon:Hotel},
 {text:"tours",path:"/app/services/tours",Icon:Compass},
 {text:"activities",path:"/app/services/activities",Icon:Sparkles},
] as const;
const more=[{text:"property",path:"/app/property",Icon:Building2},{text:"tenders",path:"/app/tenders",Icon:BriefcaseBusiness},{text:"tickets",path:"/app/services/tickets",Icon:Ticket},{text:"packages",path:"/app/packages",Icon:Globe2},{text:"transport",path:"/app/services/transfers",Icon:Route}] as const;
const travelLabels={
 en:{tours:"Tours",activities:"Activities"},
 hi:{tours:"टूर",activities:"गतिविधियाँ"},
 bn:{tours:"ট্যুর",activities:"কার্যক্রম"},
 es:{tours:"Tours",activities:"Actividades"},
} as const;
export default function AppEssentials(){
 const area=useAppExperience()?.area;
 const {language}=useAppDisplay();
 const href=(path:string)=>{
  const params=new URLSearchParams();
  if(area?.country&&["/app/hotels","/app/tenders","/app/packages"].includes(path))params.set("country",area.country);
  if(area?.city){if(["/app/hotels","/app/property","/app/packages"].includes(path))params.set("city",area.city);if(path.startsWith("/app/services/"))params.set("q",area.city);}
  return path+(params.size?"?"+params:"");
 };
 return <section data-marketplace-services="true" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-2" aria-label="Explore the marketplace">
  <div className="mb-2 flex min-h-10 items-center justify-between gap-2"><h2 className="text-xl! font-semibold! leading-tight!"><AppText id="essentials"/></h2><Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold"><AppText id="all"/><ArrowRight size={14} aria-hidden="true"/></Link></div>
  <nav aria-label="Travel shortcuts" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
   {primary.map(({text,path,Icon})=><Link key={path} href={href(path)} prefetch={false} className="gth-app-service flex min-h-[4.25rem] min-w-0 items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-soft)] text-[var(--gold)]"><Icon size={21} strokeWidth={1.7} aria-hidden="true"/></span>
    <strong className="min-w-0 break-words text-base font-semibold leading-tight">{text==="tours"||text==="activities"?travelLabels[language][text]:<AppText id={text}/>}</strong>
   </Link>)}
  </nav>
  <div data-app-trust className="mt-3 grid grid-cols-3 gap-2 pb-3 text-[9px] text-[var(--text-soft)] min-[360px]:text-[10px]"><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><LockKeyhole size={11} className="shrink-0" aria-hidden="true"/>Private research</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><ShieldCheck size={11} className="shrink-0" aria-hidden="true"/>Secure handoffs</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><Globe2 size={11} className="shrink-0" aria-hidden="true"/>Global discovery</span></div>
  <div role="navigation" className="mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="More GTH PRO services">{more.map(({text,path,Icon})=><Link key={path} href={href(path)} prefetch={false} className={APP_QUIET_PILL+" inline-flex min-h-11 min-w-0 shrink-0 basis-[calc((100%_-_0.5rem)/2)] snap-start items-center justify-center gap-2 px-2 text-sm font-semibold whitespace-nowrap sm:basis-auto"}><Icon size={15} className="shrink-0" aria-hidden="true"/><AppText id={text}/></Link>)}</div>
 </section>;
}
