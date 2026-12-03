import type {ReactNode} from "react";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";
import {appHeroImage} from "@/lib/mobile/editorial-media";
import type {AppTextKey} from "@/lib/mobile/display-preferences";
import AppText from "./AppText";
import {LUXURY_VISUALS,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight,ArrowUpRight,BriefcaseBusiness,Building2,Compass,Globe2,Hotel,LockKeyhole,Plane,Route,Search,ShieldCheck,Ticket} from "lucide-react";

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
 return <section data-marketplace-services="true" className="gth-app-section mx-auto w-full max-w-6xl px-4 py-2" aria-label="Explore the marketplace">
  <div className="gth-app-section-heading mb-2 flex min-h-10 items-center justify-between gap-2"><h2 className="text-base! font-semibold! leading-tight!"><AppText id="essentials"/></h2><Link href="/app/explore" prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="all"/> <ArrowRight size={14} aria-hidden="true"/></Link></div>
  <div className="gth-app-service-grid grid auto-rows-[4rem] grid-cols-2 gap-2 sm:grid-cols-4">{services.slice(0,4).map(({text,hint,href,Icon})=><Link key={href} href={href} prefetch={false} className="gth-app-service flex h-16 min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[var(--text)]"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-soft)] text-[var(--gold)]"><Icon size={19} strokeWidth={1.6} aria-hidden="true"/></span><span className="min-w-0"><strong className="block whitespace-nowrap text-xs font-semibold"><AppText id={text}/></strong><small className="mt-1 block whitespace-nowrap text-[10px] leading-4 text-[var(--text-soft)]"><AppText id={hint}/></small></span></Link>)}</div>
  <div data-app-trust className="gth-app-trust mt-3 grid grid-cols-3 gap-2 pb-3 text-[9px] text-[var(--text-soft)] min-[360px]:text-[10px]"><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><LockKeyhole size={11} className="shrink-0" aria-hidden="true"/> Private research</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><ShieldCheck size={11} className="shrink-0" aria-hidden="true"/> Secure handoffs</span><span className="inline-flex items-center justify-center gap-1 whitespace-nowrap"><Globe2 size={11} className="shrink-0" aria-hidden="true"/> Global discovery</span></div>
  <nav className="gth-app-more-services mt-6 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>a]:focus-visible:outline-offset-[-2px]!" aria-label="More travel services">{services.slice(4).map(({text,href,Icon})=><Link key={href} href={href} prefetch={false} className={APP_QUIET_PILL+" inline-flex min-h-11 min-w-0 shrink-0 basis-[calc((100%_-_0.5rem)/2)] snap-start sm:basis-auto items-center justify-center gap-2 px-2 text-xs font-semibold whitespace-nowrap"}><Icon size={15} className="shrink-0" aria-hidden="true"/><AppText id={text}/></Link>)}</nav>
 </section>;
}

const hubs=[
 {name:"Tokyo",subtitle:"Japan",href:"/app/destinations/tokyo",image:"/images/app/tokyo-420.webp",position:"object-center"},
 {name:"Mumbai",subtitle:"India",href:"/app/destinations/mumbai",image:"/images/app/mumbai-420.webp",position:"object-center"},
 {name:"London",subtitle:"UK",href:"/app/destinations/london",image:"/images/app/london-420.webp",position:"object-right"},
] as const;

export function AppDestinationRail(){
 return <section data-marketplace-destinations="true" aria-label="Featured destinations" className="gth-app-section mx-auto w-full max-w-6xl pt-2">
  <div className="gth-app-section-heading mb-2 flex min-h-10 items-center justify-between gap-2">
   <h2 className="text-base! font-semibold! leading-tight!"><AppText id="trending"/></h2>
   <Link prefetch={false} href="/app/destinations" className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="viewAll"/> <ArrowRight size={14} aria-hidden="true"/></Link>
  </div>
  <div className="gth-app-destination-rail flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
   {hubs.map(hub=><Link key={hub.href} href={hub.href} aria-label={`Explore ${hub.name}, ${hub.subtitle}`} prefetch={false} className="gth-app-destination-card group relative h-40 min-w-0 shrink-0 basis-[calc((100%_-_0.75rem)/2)] snap-start overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] focus:outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--gold)] focus-visible:outline-offset-[-3px] md:basis-[calc((100%_-_1.5rem)/3)]">
    <Image src={hub.image} alt="" fill unoptimized className={"object-cover transition-transform duration-150 group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none "+hub.position} sizes="(max-width:768px) 50vw,384px"/>
    <span data-app-destination-caption className="gth-glass absolute! inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl! border! border-[var(--border)]! bg-[var(--bg)]/95! bg-none! px-3 py-2 shadow-none! backdrop-blur-md before:hidden">
     <span className="min-w-0"><strong className="block whitespace-nowrap text-sm font-semibold text-[var(--text)]">{hub.name}</strong><small className="mt-0.5 block whitespace-nowrap text-[10px] text-[var(--text-soft)]">{hub.subtitle}</small></span>
     <ArrowUpRight size={17} className="shrink-0 text-[var(--text)]" aria-hidden="true"/>
    </span>
   </Link>)}
  </div>
 </section>;
}

/** Existing original visual catalogue remains shared with the website. */
export const marketplaceVisuals=LUXURY_VISUALS;

type QuickLink=readonly [string,string];
/** Shared module presentation. Existing search forms are passed as children, not cloned. */
export function ModuleHomeHero({module,title,subtitle,image,links=[],children,heading=false,compact=false}:{module:string;title:string;subtitle:string;image:string;links?:readonly QuickLink[];children?:ReactNode;heading?:boolean;compact?:boolean}){
 const Heading=heading?"h1":"p";
 const heroImage=compact?appHeroImage(image):image;
 return <section data-module-home={module} className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-6 sm:pt-6" aria-label={module+" discovery"}>
  <div data-module-hero="true" className={"rounded-[2rem] border border-[var(--border)] bg-[var(--bg-soft)] "+(children?"pb-8":"pb-3")}>
   <div className="px-4 pb-3 pt-4 sm:px-6 sm:pt-6"><p className={compact?"sr-only":"text-xs font-bold uppercase tracking-widest text-[var(--text-soft)]"}>GTH PRO · {module}</p><Heading className={compact?"font-heading text-lg! font-semibold! leading-tight!":"mt-2 max-w-3xl text-[clamp(1.65rem,6.4vw,3.25rem)] font-bold leading-[1.12] tracking-tight text-[var(--text)]"}>{title}</Heading><p className={compact?"sr-only":"mt-2 max-w-2xl text-sm leading-6 text-[var(--text-soft)]"}>{subtitle}</p>
    {!!links.length&&<nav aria-label={module+" quick links"} className="mt-3 flex flex-wrap gap-2">{links.map(([name,href])=><Link prefetch={false} key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-semibold text-[var(--text)] sm:text-sm">{name}</Link>)}</nav>}
   </div>
   <div data-module-photo="true" className={compact?"relative mx-4 h-36 overflow-hidden rounded-2xl sm:h-48":"relative mx-3 aspect-[16/9] max-h-[300px] overflow-hidden rounded-2xl sm:aspect-[21/9]"}><Image src={heroImage} alt="" fill unoptimized={compact||image.startsWith("/images/luxury/")} sizes="(max-width:768px) 100vw, 1200px" className="object-cover"/>{isIllustrativeVisual(image)&&<span className="absolute top-2 right-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span>}</div>
  </div>
  {children&&<div data-module-floating="true" className="relative z-10 mx-2 -mt-14 min-w-0 rounded-3xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--text)] shadow-[var(--shadow)] backdrop-blur-xl sm:mx-6 sm:-mt-16 sm:p-5">{children}</div>}
 </section>;
}
export function ModuleSearchLink({href,label,description}:{href:string;label:string;description:string}){return <div className="flex min-w-0 items-center gap-3"><Search className="shrink-0" size={21} aria-hidden="true"/><div className="min-w-0 flex-1"><p className="font-bold">{label}</p><p className="mt-1 text-xs text-[var(--text-soft)]">{description}</p></div><Link href={href} prefetch={false} aria-label={label} className="gth-btn-gold flex size-11 shrink-0 items-center justify-center rounded-xl"><ArrowRight size={19} aria-hidden="true"/></Link></div>;}
export function TicketSearchPanel(){return <form action="/app/search" method="get" role="search" aria-label="Find tickets and events" className="space-y-2"><p className="font-bold text-lg">Find your next event</p><div className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-1.5"><Search size={18} className="ml-2 shrink-0" aria-hidden="true"/><input type="search" name="q" required minLength={2} maxLength={80} aria-label="Search event, venue or city" placeholder="Cricket, MCG, concerts…" className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-[var(--text)]"/><input type="hidden" name="category" value="ticket"/><button className="gth-btn-gold flex size-11 shrink-0 items-center justify-center rounded-xl" aria-label="Search events"><ArrowRight size={20}/></button></div><p className="text-xs text-[var(--text-soft)]">Explore reviewed event sources, then confirm admission with the seller.</p></form>;}
const destinations=[
 {name:"Tokyo",href:"/app/destinations/tokyo",image:"/images/cities/tokyo.jpg"},
 {name:"London",href:"/app/destinations/london",image:"/images/cities/london.jpg"},
 {name:"Dubai",href:"/app/destinations/dubai",image:"/images/cities/dubai.jpg"},
 {name:"Singapore",href:"/app/destinations/singapore",image:"/images/cities/singapore.jpg"}
] as const;
export function DestinationInspirationRail(){return <section data-marketplace-destinations="true" className="mx-auto max-w-7xl px-4 py-5 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Discover the world</h2><Link prefetch={false} href="/app/destinations" className="text-xs font-semibold underline">Worldwide destination directory</Link></div><div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:grid sm:grid-cols-4">{destinations.map(d=><Link prefetch={false} key={d.href} href={d.href} className="w-[55vw] max-w-[240px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] sm:w-auto sm:max-w-none"><div className="relative aspect-[4/3]"><Image src={d.image} alt="" fill unoptimized={d.image.startsWith("/images/luxury/")} sizes="(max-width:640px) 55vw,25vw" className="object-cover"/>{isIllustrativeVisual(d.image)&&<span className="absolute top-2 right-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px]">Illustrative visual</span>}</div><div className="flex items-center justify-between gap-2 p-3 font-semibold">{d.name}<ArrowRight size={16}/></div></Link>)}</div></section>;}

const sportsHubs=[
 {name:"Melbourne (MCG)",subtitle:"Australia · cricket and events",href:"/stadiums/melbourne-cricket-ground",image:LUXURY_VISUALS.melbourne},
 {name:"Mumbai (Wankhede)",subtitle:"India · cricket and events",href:"/stadiums/wankhede-stadium",image:LUXURY_VISUALS.mumbai},
 {name:"Eden Gardens",subtitle:"India · cricket",href:"/stadiums/eden-gardens",image:LUXURY_VISUALS.tickets}
] as const;
export function FlagshipHubRail(){return <section data-marketplace-hubs="true" aria-label="Featured stadium hubs" className="mx-auto max-w-7xl px-4 pt-5 sm:px-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold text-[var(--text)]">Flagship stadium hubs</h2><Link prefetch={false} href="/stadiums" className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--text)]">Explore venue guides</Link></div><div className="mt-3 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:grid sm:grid-cols-3 sm:overflow-visible">{sportsHubs.map(hub=><Link key={hub.href} href={hub.href} prefetch={false} className="w-[62vw] max-w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] sm:w-auto sm:max-w-none"><div className="relative aspect-[4/3]"><Image src={hub.image} alt="" fill sizes="(max-width:640px) 62vw,25vw" className="object-cover" unoptimized/><span className="absolute bottom-2 left-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">AI illustrative visual</span></div><div className="p-3"><p className="font-bold text-[var(--text)]">{hub.name}</p><p className="mt-1 text-xs text-[var(--text-soft)]">{hub.subtitle}</p><span className="mt-3 flex min-h-10 items-center justify-between gap-1 text-sm font-semibold text-[var(--text)]">Explore hub <ArrowRight size={16}/></span></div></Link>)}</div><p className="text-xs text-[var(--text-soft)]">Illustrations are travel inspiration, not verified venue photographs. Actual tickets and bookings remain with the selected provider.</p></section>}
