import "server-only";
import {freeChannel,researchEdition} from "@/lib/sports/members";
import {SITE_CONFIG} from "@/lib/site-config";
import {PRIMARY_ORIGIN} from "@/lib/seo/site";
import {CalendarButton,FanFinder,ShareGuide} from "./FanTools";
import {ForecastPanel,CompareForm} from "./ForecastPanel";
import MemberAccess from "./MemberAccess";
import {destinationFlightHref} from "@/lib/destinations/ecosystem";
import {eventHotelBookingHref} from "@/lib/travel/hotel-routing";
import Image from "next/image";
import Link from "next/link";
import {CalendarDays,MapPin,Ticket,Plane,Hotel,TrainFront,ArrowUpRight,Activity} from "lucide-react";
import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import {isSport,type HubQuery,type Group,type Filter,type Sport} from "@/lib/sports/core";
import {collectionInfo,directories,jsonLd,collectionSchema,matchSchema,venueIntelligence,type CollectionMode} from "@/lib/sports/marketplace";
import type {HubData} from "@/lib/sports/hub";

// The global gradient's light-blue stop is low-contrast with small white text.
// Use existing solid theme tokens here without changing the shared button system.
const action="inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 whitespace-normal break-words rounded-xl border px-3 py-2 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)] [&>svg]:shrink-0";
const button=action+" border-[var(--border)] bg-[var(--card)] text-[var(--text)]";
const gold=action+" border-[var(--text)] bg-[var(--text)] text-[var(--bg)]";
const tabs:[Group,string][]=[["all","All"],["cricket","Cricket"],["football","Football"],["tennis","Tennis"]];
const filters:[Filter,string][]=[["upcoming","Upcoming"],["live","Live"],["results","Results"]];
function href(query:HubQuery,patch:Partial<HubQuery>,base="/sports",page=1){
  const q={...query,...patch,id:""};
  return base+"?"+new URLSearchParams({sport:q.sport,filter:q.filter,...(q.search?{search:q.search}:{}),...(page>1?{page:String(page)}:{})}).toString()+"#sports-results";
}
function time(iso:string,dateOnly=false){
  return dateOnly?iso:new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(iso))+" UTC";
}
function stamp(value:number){return time(new Date(value).toISOString());}
function MatchCard({match:m,detail=false}:{match:HubData["matches"][number];detail?:boolean}){

  const guide=PRIMARY_ORIGIN+"/predictions/"+m.predictionSlug;
  return <article className="gth-glass flex min-w-0 flex-col gap-4 rounded-3xl border border-[var(--border)] p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
      <span className="rounded-full border border-[var(--border)] px-3 py-1.5">{m.label}</span>
      <span className="text-[var(--text-soft)]">{m.source==="reviewed"?"Reviewed calendar":m.status==="live"?"Live at last update":m.status==="results"?"Completed · cached":"Cached fixture"}</span>
    </div>
    <div>
      <p className="flex items-center gap-2 text-xs text-[var(--text-soft)]"><CalendarDays size={15}/>{time(m.start,m.dateOnly)}{m.dateOnly?" · time not supplied":""}</p>
      <h2 className="mt-2 break-words text-xl font-bold sm:text-2xl">{m.title}</h2>
      {m.links.venue?<p className="mt-2 flex items-center gap-2 text-sm text-[var(--text-soft)]"><MapPin size={16}/>{m.links.venue} · {m.links.city}</p>:<p className="mt-2 text-sm text-[var(--text-soft)]">Venue not verified · choose your destination before booking.</p>}
    </div>
    {m.status==="unknown"&&m.source==="reviewed"&&<p>Pre-match forecast closed. Check the event source for results.</p>}
    {m.forecast?<ForecastPanel result={m.forecast}/>:m.group!=="other"&&m.status==="upcoming"&&<p className="text-sm text-[var(--text-soft)]">No pre-match estimate available for this fixture.</p>}
    {m.scores.length===2&&<section aria-label="Cached score" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      {m.scores.map(s=><div key={s.name} className="flex min-w-0 justify-between gap-3 py-1"><span className="min-w-0 break-words">{s.name}</span><strong className="tabular-nums">{s.score}</strong></div>)}
      <p className="mt-2 text-xs text-[var(--text-soft)]">{m.scoreUpdatedAt!==null?"Source update "+stamp(m.scoreUpdatedAt):"Source update not supplied"}{m.scoreStale?" · older snapshot":""}</p>
    </section>}
    {!detail&&<Link prefetch={false} href={"/predictions/"+m.predictionSlug} className={gold}>Match analysis & venue guide</Link>}
    {m.sourceUrl&&<a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline">Reviewed event source <ArrowUpRight className="inline" size={14}/></a>}
    <div className="flex flex-wrap gap-2">
      <ShareGuide title={m.title} url={guide}/>
      {m.status==="upcoming"&&<CalendarButton title={m.title} slug={m.predictionSlug} start={m.start} url={guide}/>}
    </div>
    <div className="mt-auto border-t border-[var(--border)] pt-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-soft)]">Plan the match-day journey</p>
      <div className="grid min-w-0 grid-cols-1 gap-2 min-[400px]:grid-cols-2">
        {m.links.tickets.startsWith("https://")?<a href={m.links.tickets} target="_blank" rel="noopener noreferrer" className={gold}><Ticket size={16}/>{m.links.ticketLabel}</a>:<Link prefetch={false} href={m.links.tickets} className={gold}><Ticket size={16}/>Tickets</Link>}
        <Link prefetch={false} href={m.links.stadium??"/stadiums"} className={button}><MapPin size={16}/>{m.links.stadium?"Venue & nearby stays":"Venue directory"}</Link>
        <Link prefetch={false} href={m.links.hotels} className={button}><Hotel size={16}/>Hotels</Link>
        <Link prefetch={false} href={m.links.flights} className={button}><Plane size={16}/>Flights</Link>
        <Link prefetch={false} href={m.links.transport} className={button}><TrainFront size={16}/>Transport</Link>
        <Link prefetch={false} href="/transfers" className={button}>Airport transfers</Link>
      </div>
    </div>
  </article>;
}
function DailyBrief({matches}:{matches:HubData["matches"]}){
  const today=new Date().toISOString().slice(0,10);
  const sameDay=matches.filter(m=>m.start.slice(0,10)===today);
  const featured=sameDay[0]??matches[0];
  return <section className="gth-glass min-w-0 space-y-3 rounded-3xl border border-[var(--border)] p-5">
    <p className="text-xs font-semibold">FREE · <time dateTime={today}>{today}</time> UTC</p>
    <h2 className="text-xl font-bold">Daily match briefing</h2>
    {featured?<><p className="text-sm">{sameDay.length?"Today in these results":"From this selection"} · {time(featured.start,featured.dateOnly)}</p>
      <h3 className="break-words text-lg font-semibold">{featured.title}</h3>
      {featured.scores.length===2?<p>Recorded score · {featured.scores.map(s=>s.name+" "+s.score).join(" · ")}</p>:
       <p className="text-sm">{featured.links.venue?featured.links.venue+" · "+featured.links.city:"Confirm the venue with the organizer."} {featured.dateOnly?"Check the start time before choosing your train or flight.":"Check the latest team announcement before kickoff."}</p>}
      <Link className={button} prefetch={false} href={"/predictions/"+featured.predictionSlug}>Read free match preview</Link></>:
      <p>No matching fixtures in this selection. <Link href="/sports" className="underline">Browse all sports</Link></p>}
  </section>;
}
export default function SportsHub({data,query,invalid=false,mode="sports"}:{data:HubData;query:HubQuery;invalid?:boolean;mode?:CollectionMode}){
  const info=collectionInfo(mode),scope=isSport(mode)?mode:undefined,base=info.path;
  const allowedTabs=scope?tabs.filter(([id])=>id===scope):tabs;
  const channel=freeChannel();
  const leagues=data.leagues.filter(l=>!scope||l.group===scope);
  return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]">
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-12 pt-4 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(collectionSchema(mode))}}/>
      <SportsNavigation/>
      <section className="gth-glass overflow-hidden rounded-3xl border border-[var(--border)] lg:grid lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-4 p-5 sm:p-8">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--text)]"><Activity size={17}/> GTH PRO · Sports & match-day travel</p>
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl">{info.title}</h1>
          <p className="max-w-xl text-sm leading-6 text-[var(--text-soft)] sm:text-base">{info.description}</p>
          <div className="flex flex-wrap gap-2"><Link className={gold} href="/tickets/sports" prefetch={false}><Ticket size={16}/>Sports tickets</Link><Link className={button} href="/stadiums" prefetch={false}><MapPin size={16}/>Stadium guides</Link></div>
        </div>
        <div className="relative aspect-[16/9] min-w-0 lg:aspect-auto lg:min-h-[300px]">
          <Image src={LUXURY_VISUALS.tickets} alt="Stadium atmosphere — editorial sports travel inspiration" fill unoptimized sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" priority/>
        </div>
      </section>
      {mode==="predictions"||scope?<CompareForm key={mode} scope={scope}/>:<Link className={gold} href="/predictions#compare-form" prefetch={false}>Compare teams and players</Link>}
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <DailyBrief matches={data.matches}/>
        <section className="gth-glass space-y-3 rounded-3xl border border-[var(--border)] p-5">
          <h2 className="text-xl font-bold">Follow match day</h2>
          <p>Explore free previews, venue access and travel guides. Selected fixtures also offer a single-match research pass.</p>
          {mode!=="predictions"&&scope!=="tennis"&&<FanFinder origin={PRIMARY_ORIGIN} scope={scope==="football"?"Football":scope==="cricket"?"Cricket":undefined}/>}
          <Link href="/stadiums" className={button} prefetch={false}>Browse stadium guides</Link>
          {channel&&<a href={channel} className="gth-btn gth-btn-gold" target="_blank" rel="noopener noreferrer">Free Telegram updates</a>}
        </section>
      </div>
      <details className="rounded-2xl border border-[var(--border)] p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Data usage · Automatic refresh off</summary>
        <p className="mt-2">Monthly safety limit · 100 credits maximum, 25 held in reserve. Reading fixtures uses no provider credits. The allowance requires manual review and does not reset automatically.</p>
      </details>
      <section aria-label="Sports filters" className="gth-glass rounded-3xl border border-[var(--border)] p-4 sm:p-6">
        <div className="flex flex-wrap gap-2" aria-label="Sport">{allowedTabs.map(([id,label])=><Link prefetch={false} aria-current={query.sport===id?"page":undefined} key={id} className={query.sport===id?gold:button} href={href(query,{sport:id},base)}>{label}</Link>)}</div>
        <form action={base} method="get" role="search" className="mt-4 grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <input type="hidden" name="filter" value={query.filter}/>
          <label className="min-w-0 text-sm font-medium">Competition<select name="sport" defaultValue={query.sport} className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3">{!scope&&<option value="all">All competitions</option>}{allowedTabs.filter(([id])=>id!=="all").map(([id,label])=><option key={id} value={id}>{label} · all</option>)}{leagues.map(l=><option value={l.id} key={l.id}>{l.label}{l.active===false?" (not active in cached catalog)":""}</option>)}</select></label>
          <label className="min-w-0 text-sm font-medium">Search teams or events<input name="search" type="search" defaultValue={query.search} maxLength={80} placeholder="Team, event or league" className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"/></label>
          <button type="submit" className={gold+" self-end"}>Find matches</button>
        </form>
        <nav aria-label="Match status" className="mt-4 flex flex-wrap gap-2">{filters.map(([id,label])=><Link key={id} prefetch={false} aria-current={query.filter===id?"page":undefined} href={href(query,{filter:id},base)} className={query.filter===id?gold:button}>{label}</Link>)}</nav>
      </section>
      {invalid&&<p role="alert" className="rounded-xl border border-[var(--border)] p-3">Invalid filters. Showing the default view.</p>}
      <section id="sports-results" className="scroll-mt-24" aria-labelledby="sports-results-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-[var(--text)]">Match centre</p><h2 id="sports-results-title" className="mt-1 text-2xl font-bold">{filters.find(f=>f[0]===query.filter)?.[1]} events</h2></div>
          <Link prefetch={false} className={button} href={href(query,{sport:scope??"all",filter:"upcoming",search:""},base)}>Reset filters</Link>
        </div>
        <p role="status" className="mb-4 rounded-xl border border-[var(--border)] p-3 text-sm text-[var(--text-soft)]">{data.state==="cached"?"Cached provider snapshots. Latest stored refresh: "+(data.asOf!==null?stamp(data.asOf):"not available")+". No automatic live polling.":"Fixtures from the reviewed event calendar."} Cricket and some tennis competitions do not currently support the scores feed.</p>
        {data.matches.length?<div className="grid min-w-0 gap-4 lg:grid-cols-2">{data.matches.map(m=><MatchCard key={(m.league??"reviewed")+":"+m.id} match={m}/>)}</div>:<div className="gth-glass rounded-3xl border border-[var(--border)] p-6"><h3 className="text-lg font-semibold">No matching verified snapshot</h3><p className="mt-2 text-sm text-[var(--text-soft)]">This does not establish that no match is taking place. Try another filter or consult official ticket and venue sources.</p><Link prefetch={false} className={button+" mt-4"} href="/tickets/sports">Explore official sources</Link></div>}
        {data.pages>1&&<nav aria-label="Match pages" className="mt-4 flex flex-wrap items-center gap-2">
          {data.page>1&&<Link className={button} prefetch={false} href={href(query,{},base,data.page-1)}>Previous</Link>}
          <span>Page {data.page} of {data.pages} · {data.total} matches</span>
          {data.page<data.pages&&<Link className={button} prefetch={false} href={href(query,{},base,data.page+1)}>Next</Link>}
        </nav>}
      </section>
      <Methodology/>
      <Directories scope={scope}/>
      <p className="text-xs leading-6 text-[var(--text-soft)]">Ticket availability and booking terms must be confirmed by the seller. <Link className="underline" href="/affiliate-disclosure">Booking information</Link></p>
    </div>
  </main>;
}

export function SportsNavigation(){
  return <nav aria-label="Sports marketplace" className="flex flex-wrap gap-2">
    {([["/sports","All sports"],["/sports/cricket","Cricket"],["/sports/football","Football"],["/sports/tennis","Tennis"],["/predictions","Win predictions"]] as const).map(([path,label])=><Link key={path} prefetch={false} href={path} className={button}>{label}</Link>)}
  </nav>;
}
function Methodology(){
  return <section className="gth-glass rounded-3xl border border-[var(--border)] p-5 space-y-2">
    <h2 className="text-xl font-bold">How we research matches</h2>
    <p className="text-sm leading-6 text-[var(--text-soft)]">Our previews use reviewed event calendars and recorded scores. Check the publication time before relying on a score. A fixture date alone does not confirm the start time. Research is for information only and cannot guarantee a result.</p>
  </section>;
}
function Directories({scope}:{scope?:Sport}){
  const {venues,portals}=directories(scope);
  return <section aria-label="Match-day directories" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-bold">Featured stadium guides</h2><Link className={button} href="/stadiums" prefetch={false}>All stadiums</Link></div>
    {venues.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{venues.map(v=><article key={v.slug} className="gth-glass rounded-2xl border border-[var(--border)] p-4 space-y-2"><p className="text-xs text-[var(--text-soft)]">{v.city} · {v.country}</p><h3 className="font-bold">{v.name}</h3>
      <p className="text-sm leading-6">{venueIntelligence(v.slug)?.transit??v.overview}</p><p className="text-sm text-[var(--text-soft)]">{v.sports.join(" · ")}</p><Link prefetch={false} className={button} href={"/stadiums/"+v.slug}>Venue & nearby stays</Link>
      <nav aria-label={"Plan a visit to "+v.name} className="grid grid-cols-2 gap-2">
        <Link className={button} prefetch={false} href={eventHotelBookingHref(v.city,v.countryCode)}>Hotels</Link>
        <Link className={button} prefetch={false} href={destinationFlightHref(v.flightCity??v.city,v.countryCode)}>Flights</Link>
        <Link className={button} prefetch={false} href="/transfers">Transfers</Link>
        <Link className={gold} prefetch={false} href={"/stadiums/"+v.slug+"#venue-tickets"}>Tickets</Link>
      </nav></article>)}</div>:<p className="text-sm text-[var(--text-soft)]">No dedicated verified stadium guide for this sport in the current directory. Use the official tournament sources to confirm the venue.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-bold">Official tournament directories</h2><Link prefetch={false} className={button} href="/tickets/sports">Sports tickets</Link></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{portals.map(p=><a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="gth-glass min-w-0 break-words rounded-2xl border border-[var(--border)] p-4"><span className="block font-semibold">{p.name} <ArrowUpRight size={14} className="inline"/></span><span className="mt-1 block text-xs text-[var(--text-soft)]">{p.region} · {p.kind==="official-tickets"?"Official ticket portal":"Official schedule"}</span></a>)}</div>
    <div className="flex flex-wrap gap-2"><Link className={button} href="/hotels" prefetch={false}>Find hotels</Link><Link className={button} href="/flights" prefetch={false}>Find flights</Link><Link className={button} href="/transport" prefetch={false}>Airport & city transport</Link></div>
  </section>;
}
export function PredictionDetail({match,related}:{match:HubData["matches"][number];related:HubData["matches"]}){
  const channel=freeChannel();
  const venue=venueIntelligence(match.venueSlug);
  return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]">
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(matchSchema(match))}}/>
      <SportsNavigation/>
      <header className="gth-glass rounded-3xl border border-[var(--border)] p-5 sm:p-8">
        <p className="text-sm font-semibold">{match.label} · {match.source==="reviewed"?"Reviewed event calendar":"Cached provider fixture"}</p>
        <h1 className="mt-2 break-words text-3xl font-bold sm:text-4xl">{match.title} — match analysis</h1>
        <p className="mt-2 text-sm text-[var(--text-soft)]">{match.links.city??"Venue not verified"} · {time(match.start,match.dateOnly)}</p>
      </header>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <MatchCard match={match} detail/>
        <section className="gth-glass rounded-3xl border border-[var(--border)] p-5 space-y-3">
          <h2 className="text-xl font-bold">Venue & match-day intelligence</h2>
          {venue?<><h3 className="font-semibold">{venue.name}</h3><p>{venue.overview}</p><p>{venue.seating}</p>{venue.transit&&<p><strong>Transit:</strong> {venue.transit}</p>}<Link className={gold} prefetch={false} href={match.links.stadium!}>Stadium guide & nearby stays</Link></>:<><p className="text-[var(--text-soft)]">The source does not confirm a venue or city. Check the official organizer before booking non-refundable travel. No location has been inferred from team names.</p><Link className={button} prefetch={false} href="/stadiums">Explore venue directory</Link></>}
        </section>
      </div>
      <section className="gth-glass space-y-3 rounded-3xl p-5">
        <h2 className="text-xl font-bold">What to watch</h2>
        <p>{match.group==="cricket"?"Compare powerplay runs and wickets lost at the same stage of each innings. Check the toss, pitch report and confirmed playing XIs before interpreting a change in tempo.":
          match.group==="football"?"Compare shots on target before and after substitutions. Check whether a change in the score altered the way each side pressed.":
          match.group==="tennis"?"Compare first-serve points won and break points faced by set. A short run of games can hide a change in return pressure.":
          "Check the organizer’s running order, admission times and venue access before departure."}</p>
        {channel&&<a href={channel} className={button} target="_blank" rel="noopener noreferrer">Free Telegram updates</a>}
      </section>
      {researchEdition(match)&&<MemberAccess key={match.predictionSlug} slug={match.predictionSlug} requestHref={"mailto:"+SITE_CONFIG.supportEmail+"?subject="+encodeURIComponent("Research pass request - "+match.predictionSlug)}/>}
      <Methodology/>
      <section className="space-y-3"><h2 className="text-xl font-bold">Related fixtures</h2>{related.length?<div className="grid gap-3 sm:grid-cols-2">{related.map(m=><Link key={m.predictionSlug} className="gth-glass rounded-2xl border border-[var(--border)] p-4 break-words" prefetch={false} href={"/predictions/"+m.predictionSlug}><strong>{m.title}</strong><span className="block text-sm text-[var(--text-soft)]">{time(m.start,m.dateOnly)}</span></Link>)}</div>:<p>No other verified upcoming fixtures in this category at the moment.</p>}<Link className={button} prefetch={false} href={isSport(match.group)?"/sports/"+match.group:"/sports"}>Browse more fixtures</Link></section>
      <p className="text-xs text-[var(--text-soft)]">Ticket availability and travel terms must be confirmed with the seller. <Link href="/affiliate-disclosure" className="underline">Booking information</Link></p>
    </div>
  </main>;
}
