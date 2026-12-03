import type {AppTextKey} from "@/lib/mobile/display-preferences";
import AppText from "./AppText";
import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight,BriefcaseBusiness,Building2,Compass,Globe2,Hotel,LockKeyhole,MapPin,Plane,Route,ShieldCheck,Ticket} from "lucide-react";

const services=[
 {name:"Hotels",text:"hotels",detail:"Find your next stay",hint:"findStay",href:"/app/hotels",Icon:Hotel},
 {name:"Flights",text:"flights",detail:"Explore every route",hint:"findFlight",href:"/app/flights",Icon:Plane},
 {name:"Real Estate",text:"property",detail:"Discover your next move",hint:"findHome",href:"/app/property",Icon:Building2},
 {name:"Tenders",text:"tenders",detail:"Business opportunities",hint:"findTender",href:"/app/tenders",Icon:BriefcaseBusiness},
 {name:"Experiences",text:"experiences",detail:"Make more memories",hint:"findStay",href:"/app/services/activities",Icon:Compass},
 {name:"Tickets",text:"tickets",detail:"Events & match passes",hint:"findStay",href:"/app/services/tickets",Icon:Ticket},
 {name:"Packages",text:"packages",detail:"Build your own journey",hint:"findStay",href:"/app/packages",Icon:Globe2},
 {name:"Transport",text:"transport",detail:"Transfers & car rentals",hint:"findStay",href:"/app/services/transfers",Icon:Route},
] as const;

const headingKeys:Record<string,AppTextKey>={"Hotels & Stays":"hotels","Flights":"flights","Real Estate":"property","Tenders & Business":"tenders","Destinations":"destinations","Build your trip":"packages"};
/** Shared app hero. Presentation stays in globals.css; supplier content is untouched. */
export function MarketplaceHero({title,subtitle,image,compact=false}:{title:string;subtitle:string;image:string;compact?:boolean}){
 if(!compact)return <section data-marketplace-hero="true" className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6" aria-label={title}>
  <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow)]">
   <div className="relative aspect-[16/7] overflow-hidden"><Image src={image} alt="" fill unoptimized={image.startsWith("/images/luxury/")} sizes="(max-width:768px) 100vw, 1100px" className="object-cover"/><span className="absolute bottom-2 right-2 rounded-full bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span></div>
   <div className="p-4"><p className="text-xs font-bold uppercase tracking-widest text-[var(--text-soft)]">GTH PRO Global</p><p className="mt-1 text-2xl font-bold tracking-tight">{title}</p><p className="mt-1 text-sm text-[var(--text-soft)]">{subtitle}</p></div>
  </div>
 </section>;
 return <section data-marketplace-hero="true" className="gth-app-page-hero mx-auto w-full max-w-6xl bg-[var(--card)] px-4 py-3 text-[var(--text)]" aria-label={title}>
  <div><h2 className="text-base! font-semibold! leading-tight!">{headingKeys[title]?<AppText id={headingKeys[title]}/>:title}</h2><p className="sr-only">{subtitle}</p></div>
 </section>;
}

export function MarketplaceServices(){
 return <section data-marketplace-services="true" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3" aria-label="Explore the marketplace">
  <div className="gth-app-section-heading mb-2 flex min-h-10 items-center justify-between gap-2"><h2 className="text-base! font-semibold! leading-tight!"><AppText id="essentials"/></h2><Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="all"/> <ArrowRight size={14} aria-hidden="true"/></Link></div>
  <div className="gth-app-service-grid grid grid-cols-2 gap-2 sm:grid-cols-4">{services.slice(0,4).map(({text,hint,href,Icon})=><Link key={href} href={href} prefetch={false} className="gth-app-service flex min-h-14 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-[var(--text)]"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-soft)] text-[var(--gold)]"><Icon size={19} strokeWidth={1.6} aria-hidden="true"/></span><span className="min-w-0"><strong className="block text-xs font-semibold"><AppText id={text}/></strong><small className="mt-1 block text-[10px] leading-4 text-[var(--text-soft)]"><AppText id={hint}/></small></span></Link>)}</div>
  <nav className="gth-app-more-services mt-2 flex gap-2 overflow-x-auto py-1" aria-label="More travel services">{services.slice(4).map(({text,href,Icon})=><Link key={href} href={href} prefetch={false} className="gth-glass inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[11px]"><Icon size={15} aria-hidden="true"/><AppText id={text}/></Link>)}</nav>
  <div className="gth-app-trust mt-2 flex flex-wrap items-center justify-center gap-3 text-[10px] text-[var(--text-soft)]"><span className="inline-flex items-center gap-1"><LockKeyhole size={13} aria-hidden="true"/> Private research</span><span className="inline-flex items-center gap-1"><ShieldCheck size={13} aria-hidden="true"/> Secure handoffs</span><span className="inline-flex items-center gap-1"><Globe2 size={13} aria-hidden="true"/> Global discovery</span></div>
 </section>;
}

const hubs=[
 {name:"Tokyo",subtitle:"Japan",href:"/app/destinations/tokyo",image:"/images/app/tokyo-420.webp"},
 {name:"Mumbai",subtitle:"India",href:"/app/destinations/mumbai",image:"/images/app/mumbai-420.webp"},
 {name:"London",subtitle:"United Kingdom",href:"/app/destinations/london",image:"/images/app/london-420.webp"},
] as const;

export function FlagshipHubRail(){
 return <section data-marketplace-hubs="true" aria-label="Featured destination and venue hubs" className="gth-app-section mx-auto w-full max-w-6xl py-3">
  <div className="gth-app-section-heading mb-2 flex min-h-10 items-center justify-between gap-2"><h2 className="text-base! font-semibold! leading-tight!"><AppText id="trending"/></h2><Link prefetch={false} href="/app/destinations" className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="viewAll"/> <ArrowRight size={14} aria-hidden="true"/></Link></div>
  <div className="gth-app-destination-rail flex snap-x snap-mandatory gap-2 overflow-x-auto touch-auto pb-2">{hubs.map(hub=><Link key={hub.href} href={hub.href} prefetch={false} className="gth-app-destination-card relative flex h-32 w-[38%] min-w-[118px] max-w-52 shrink-0 snap-start items-end overflow-hidden rounded-xl bg-[var(--bg-soft)]"><Image src={hub.image} alt="" fill unoptimized className="object-cover" sizes="(max-width:640px) 40vw,210px"/><span className="relative z-10 block w-full bg-[var(--card-strong)] px-2 py-1.5 text-xs font-semibold text-[var(--text)]">{hub.name}<small className="mt-0.5 block text-[10px] font-normal text-[var(--text-soft)]"><MapPin size={10} className="inline" aria-hidden="true"/> {hub.subtitle}</small></span></Link>)}</div>
 </section>;
}

/** Existing original visual catalogue remains shared with the website. */
export const marketplaceVisuals=LUXURY_VISUALS;
