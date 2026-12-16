import "server-only";
import Image from "next/image";
import Link from "next/link";
import {CalendarDays,MapPin,Ticket,Plane,Hotel,TrainFront,ArrowUpRight,Activity} from "lucide-react";
import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import {type HubQuery,type Group,type Filter} from "@/lib/sports/core";
import type {HubData} from "@/lib/sports/hub";

// The global gradient's light-blue stop is low-contrast with small white text.
// Use existing solid theme tokens here without changing the shared button system.
const action="inline-flex min-h-11 min-w-0 max-w-full items-center justify-center gap-2 whitespace-normal break-words rounded-xl border px-3 py-2 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text)] [&>svg]:shrink-0";
const button=action+" border-[var(--border)] bg-[var(--card)] text-[var(--text)]";
const gold=action+" border-[var(--text)] bg-[var(--text)] text-[var(--bg)]";
const tabs:[Group,string][]=[["all","All"],["cricket","Cricket"],["football","Football"],["tennis","Tennis"]];
const filters:[Filter,string][]=[["upcoming","Upcoming"],["live","Live"],["results","Results"]];
function href(query:HubQuery,patch:Partial<HubQuery>){
  const q={...query,...patch,id:""};
  return "/sports?"+new URLSearchParams({sport:q.sport,filter:q.filter,...(q.search?{search:q.search}:{})}).toString()+"#sports-results";
}
function time(iso:string,dateOnly=false){
  return dateOnly?iso:new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(iso))+" UTC";
}
function stamp(value:number){return time(new Date(value).toISOString());}
function MatchCard({match:m}:{match:HubData["matches"][number]}){
  const currentOdds=m.insight&&m.status==="upcoming";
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
    {m.scores.length===2&&<section aria-label="Cached score" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      {m.scores.map(s=><div key={s.name} className="flex min-w-0 justify-between gap-3 py-1"><span className="min-w-0 break-words">{s.name}</span><strong className="tabular-nums">{s.score}</strong></div>)}
      <p className="mt-2 text-xs text-[var(--text-soft)]">{m.scoreUpdatedAt!==null?"Source update "+stamp(m.scoreUpdatedAt):"Source update not supplied"}{m.scoreStale?" · older snapshot":""}</p>
    </section>}
    {currentOdds?<section aria-label="Market probability insight" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
      <h3 className="font-semibold">Market-implied probabilities</h3>
      <p className="mt-1 text-xs text-[var(--text-soft)]">{m.insight!.books} complete market{m.insight!.books===1?"":"s"} · margin-normalized average · {m.oddsStale?"stale snapshot":"cached snapshot"}</p>
      {m.insight!.outcomes.map(o=><div key={o.name} className="mt-3">
        <div className="flex min-w-0 justify-between gap-2 text-sm"><span className="min-w-0 break-words">{o.name}</span><strong className="shrink-0 tabular-nums">{(o.probability*100).toFixed(1)}%</strong></div>
        <progress aria-label={o.name+" implied probability"} max={1} value={o.probability} className="mt-1 h-2 w-full accent-[var(--gold)]"/>
        <p className="text-xs text-[var(--text-soft)]">Mean decimal odds {o.decimal.toFixed(2)}</p>
      </div>)}
      <p className="mt-3 text-xs text-[var(--text-soft)]">{m.oddsUpdatedAt!==null?"Snapshot "+stamp(m.oddsUpdatedAt)+". ":""}Market estimates, not independently calibrated predictions or betting advice.</p>
    </section>:<p className="rounded-xl border border-[var(--border)] p-3 text-sm text-[var(--text-soft)]">{m.status==="results"?"Result from cached score feed.":"No eligible odds snapshot for this event."}</p>}
    {m.sourceUrl&&<a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline">Reviewed event source <ArrowUpRight className="inline" size={14}/></a>}
    <div className="mt-auto border-t border-[var(--border)] pt-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-soft)]">Plan the match-day journey</p>
      <div className="grid min-w-0 grid-cols-1 gap-2 min-[400px]:grid-cols-2">
        {m.links.tickets.startsWith("https://")?<a href={m.links.tickets} target="_blank" rel="noopener noreferrer" className={gold}><Ticket size={16}/>{m.links.ticketLabel}</a>:<Link prefetch={false} href={m.links.tickets} className={gold}><Ticket size={16}/>Tickets</Link>}
        <Link prefetch={false} href={m.links.stadium??"/stadiums"} className={button}><MapPin size={16}/>{m.links.stadium?"Venue & nearby stays":"Venue directory"}</Link>
        <Link prefetch={false} href={m.links.hotels} className={button}><Hotel size={16}/>Hotels</Link>
        <Link prefetch={false} href={m.links.flights} className={button}><Plane size={16}/>Flights</Link>
        <Link prefetch={false} href={m.links.transport} className={button+" min-[400px]:col-span-2"}><TrainFront size={16}/>Transport</Link>
      </div>
    </div>
  </article>;
}
export default function SportsHub({data,query,invalid=false}:{data:HubData;query:HubQuery;invalid?:boolean}){
  return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]">
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-12 pt-4 sm:px-6">
      <section className="gth-glass overflow-hidden rounded-3xl border border-[var(--border)] lg:grid lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-4 p-5 sm:p-8">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--text)]"><Activity size={17}/> GTH PRO · Sports & match-day travel</p>
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl">Follow the game.<br/>Plan the journey.</h1>
          <p className="max-w-xl text-sm leading-6 text-[var(--text-soft)] sm:text-base">Cricket, football and tennis fixtures, source-backed market insights and connected travel. Discover ticket sources without confusing a calendar with live availability.</p>
          <div className="flex flex-wrap gap-2"><Link className={gold} href="/tickets/sports" prefetch={false}><Ticket size={16}/>Sports tickets</Link><Link className={button} href="/stadiums" prefetch={false}><MapPin size={16}/>Stadium guides</Link></div>
        </div>
        <div className="relative aspect-[16/9] min-w-0 lg:aspect-auto lg:min-h-[300px]">
          <Image src={LUXURY_VISUALS.tickets} alt="Stadium atmosphere — editorial sports travel inspiration" fill unoptimized sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" priority/>
        </div>
      </section>
      <section aria-label="Sports filters" className="gth-glass rounded-3xl border border-[var(--border)] p-4 sm:p-6">
        <div className="flex flex-wrap gap-2" aria-label="Sport">{tabs.map(([id,label])=><Link prefetch={false} aria-current={query.sport===id?"page":undefined} key={id} className={query.sport===id?gold:button} href={href(query,{sport:id})}>{label}</Link>)}</div>
        <form action="/sports" method="get" role="search" className="mt-4 grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <input type="hidden" name="filter" value={query.filter}/>
          <label className="min-w-0 text-sm font-medium">Competition<select name="sport" defaultValue={query.sport} className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"><option value="all">All competitions</option>{tabs.slice(1).map(([id,label])=><option key={id} value={id}>{label} · all</option>)}{data.leagues.map(l=><option value={l.id} key={l.id}>{l.label}{l.active===false?" (not active in cached catalog)":""}</option>)}</select></label>
          <label className="min-w-0 text-sm font-medium">Search teams or events<input name="search" type="search" defaultValue={query.search} maxLength={80} placeholder="Team, event or league" className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"/></label>
          <button type="submit" className={gold+" self-end"}>Find matches</button>
        </form>
        <nav aria-label="Match status" className="mt-4 flex flex-wrap gap-2">{filters.map(([id,label])=><Link key={id} prefetch={false} aria-current={query.filter===id?"page":undefined} href={href(query,{filter:id})} className={query.filter===id?gold:button}>{label}</Link>)}</nav>
      </section>
      {invalid&&<p role="alert" className="rounded-xl border border-[var(--border)] p-3">Invalid filters. Showing the default view.</p>}
      <section id="sports-results" className="scroll-mt-24" aria-labelledby="sports-results-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-[var(--text)]">Match centre</p><h2 id="sports-results-title" className="mt-1 text-2xl font-bold">{filters.find(f=>f[0]===query.filter)?.[1]} events</h2></div>
          <Link prefetch={false} className={button} href={href(query,{sport:"all",filter:"upcoming",search:""})}>Reset filters</Link>
        </div>
        <p role="status" className="mb-4 rounded-xl border border-[var(--border)] p-3 text-sm text-[var(--text-soft)]">{data.state==="cached"?"Cached provider snapshots. Latest stored refresh: "+(data.asOf!==null?stamp(data.asOf):"not available")+". No automatic live polling.":"Provider snapshots unavailable. Showing reviewed calendar events where available; no scores or odds are invented."} Cricket and some tennis competitions do not currently support the scores feed.</p>
        {data.matches.length?<div className="grid min-w-0 gap-4 lg:grid-cols-2">{data.matches.map(m=><MatchCard key={(m.league??"reviewed")+":"+m.id} match={m}/>)}</div>:<div className="gth-glass rounded-3xl border border-[var(--border)] p-6"><h3 className="text-lg font-semibold">No matching verified snapshot</h3><p className="mt-2 text-sm text-[var(--text-soft)]">This does not establish that no match is taking place. Try another filter or consult official ticket and venue sources.</p><Link prefetch={false} className={button+" mt-4"} href="/tickets/sports">Explore official sources</Link></div>}
      </section>
      <p className="text-xs leading-6 text-[var(--text-soft)]">Market probabilities are mathematical estimates from available head-to-head prices, not guaranteed outcomes. Ticket availability and booking terms must be confirmed by the seller. GTH PRO does not accept wagers. <Link className="underline" href="/affiliate-disclosure">Booking information</Link></p>
    </div>
  </main>;
}
