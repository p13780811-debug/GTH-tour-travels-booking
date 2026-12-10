"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { cleanLinkPlace, cleanLinkCurrency, cleanLinkLocale, linkDate } from "@/lib/router/deepLinkFactory";
import Link from "next/link";
import dynamic from "next/dynamic";
import {railBookingChoices} from "@/lib/travel/rail-booking-choices";
import RailStationInput from "./RailStationInput";
import GroundCityInput from "./GroundCityInput";
import {isTerminalMode,transportTerminals,terminalSearchHref} from "@/lib/travel/transport-terminals";
import {railStationSeeds,railStationIndexPath,readRailStationIndex,type RailStation} from "@/lib/travel/rail-stations";
import { ArrowLeftRight, ArrowRight, BusFront, CarFront, ChevronDown, Clock3, Globe2, Headphones, Minus, Plus, ShieldCheck, Ship, Ticket, TrainFront } from "lucide-react";
import { railPasses, transportModes, transportRegions, transportRoutes, type TransportConsoleMode, type TransportRegion } from "@/lib/travel/transport-console-data";

const TransportComparison=dynamic(()=>import("./TransportComparison"),{ssr:false});
const RailBookingOptions=dynamic(()=>import("./RailBookingOptions"),{ssr:false});
const InternationalRailSearch=dynamic(()=>import("./InternationalRailSearch"),{ssr:false});

const icons = {train:TrainFront,bus:BusFront,ferry:Ship,transfer:CarFront,pass:Ticket};
const modeLabel = {train:"Train",bus:"Bus",ferry:"Ferry",transfer:"Transfer"};
const subscribeToLocation = () => () => {};
const preferences = ["Fastest","Cheapest","Direct","Sleeper/VIP"] as const;
type Preference = typeof preferences[number];
const field = "block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]";
const outline = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]";
const panel = "rounded-3xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)]";
const trust = [
  {Icon:Ticket,title:"Instant Digital E-Tickets",detail:"On eligible departures"},
  {Icon:Globe2,title:"100+ Countries",detail:"Transport network coverage"},
  {Icon:ShieldCheck,title:"Verified Operators",detail:"Review operator details at checkout"},
  {Icon:Headphones,title:"24/7 Support",detail:"Where offered by your booking provider"},
];
const faqs = [
  ["Where do I book and pay?","Continue to the selected booking partner to check seats, confirm your stations and pay. Your partner handles confirmation and booking support."],
  ["Are the displayed fares live?","The route cards use published reference fares and example journey times. Check the partner for the price, schedule and fees on your date."],
  ["Do my preferences carry over to checkout?","Preferences help you explore the route cards. Confirm the speed, price, direct service or sleeper class in the partner’s results. Some partners also ask you to confirm your date and passenger count."],
  ["Does a rail pass include a seat reservation?","It depends on the network and the service. Check pass eligibility, whether you need a separate reservation and any supplement before purchase."],
] as const;

function localDate(date = new Date()) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}

function dateChoice(label: string) {
  const date = new Date();
  const offset = label==="Tomorrow" ? 1 : label==="Weekend" ? (6-date.getDay()+7)%7 : 0;
  date.setDate(date.getDate()+offset);
  return localDate(date);
}

function duration(minutes: number) {
  return [`${Math.floor(minutes/60)}h`,minutes%60 ? `${minutes%60}m` : ""].filter(Boolean).join(" ");
}

function regionFor(mode: TransportConsoleMode): TransportRegion {
  return mode==="ferry"||mode==="transfer" ? "SE Asia" : "India";
}

function pill(selected: boolean) {
  return selected ? "gth-btn-gold inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold" : outline;
}

export default function FlagshipTransportConsole({initialMode,headingClass,enableComparison=false,railOnly=false,fixedMode=false}:{initialMode:TransportConsoleMode;headingClass:string;enableComparison?:boolean;railOnly?:boolean;fixedMode?:boolean}) {
  // Prevent pre-hydration clicks being lost when the interactive console mounts.
  const ready = useSyncExternalStore(subscribeToLocation,()=>true,()=>false);
  const [mode,setMode] = useState(initialMode);
  const [internationalRail,setInternationalRail]=useState(false);
  const [from,setFrom] = useState("");
  const [to,setTo] = useState("");
  const [date,setDate] = useState("");
  const [people,setPeople] = useState(1);
  const [region,setRegion] = useState<TransportRegion>(regionFor(initialMode));
  const [preference,setPreference] = useState<Preference|null>(null);
  const [requestedCurrency,setRequestedCurrency]=useState<string|null>(null);
  const [requestedLocale,setRequestedLocale]=useState<string|null>(null);
  const [railFallback,setRailFallback]=useState(false);
  const [compare,setCompare]=useState(false);
  const [railResults,setRailResults]=useState(false);
  const terminalId=useId();
  const [fromTerminal,setFromTerminal]=useState("");
  const [toTerminal,setToTerminal]=useState("");
  const [terminalError,setTerminalError]=useState(false);
  const fromStops=isTerminalMode(mode)?transportTerminals(mode,from):[];
  const toStops=isTerminalMode(mode)?transportTerminals(mode,to):[];
  const [stations,setStations]=useState<readonly RailStation[]>(railStationSeeds);
  useEffect(()=>{
    if(mode!=="train")return;
    const abort=new AbortController();
    fetch(railStationIndexPath,{signal:abort.signal}).then(r=>r.ok?r.json():null)
      .then(r=>{if(!abort.signal.aborted)setStations(readRailStationIndex(r));}).catch(()=>{});
    return ()=>abort.abort();
  },[mode]);
  useEffect(()=>{
    const p=new URLSearchParams(window.location.search);
    const one=(key:string)=>p.getAll(key).length===1?p.get(key):null;
    const kind=one("mode");if(!fixedMode&&!railOnly&&(kind==="train"||kind==="bus"||kind==="ferry"||kind==="transfer")){setMode(kind);setRegion(regionFor(kind));}
    setRailResults(kind==="train"&&one("railSearch")==="1");
    const origin=cleanLinkPlace(one("from"),80),destination=cleanLinkPlace(one("to"),80);
    if(origin)setFrom(origin);if(destination)setTo(destination);
    const departure=one("date");if(departure&&Number.isFinite(linkDate(departure))&&departure>=localDate())setDate(departure);
    const passengers=one("people");if(passengers&&/^[1-8]$/.test(passengers))setPeople(Number(passengers));
    setRequestedCurrency(cleanLinkCurrency(one("currency")));setRequestedLocale(cleanLinkLocale(one("locale")));
    setRailFallback(kind==="train"&&one("railFallback")==="1");
    if((kind==="train"||initialMode==="train")&&(one("railFallback")==="1"||one("railRegion")==="worldwide"))setInternationalRail(true);
  },[railOnly,fixedMode,initialMode]);
  const invalid = useSyncExternalStore(subscribeToLocation,
    () => new URLSearchParams(window.location.search).get("search")==="invalid", () => false);
  const routes = transportRoutes.filter(route=>(!railOnly||route.mode==="train")&&(!fixedMode||mode==="pass"||route.mode===mode)&&route.region===region && (preference!=="Sleeper/VIP"||route.premium) &&
    (preference!=="Direct"||route.direct));
  if (preference==="Fastest") routes.sort((a,b)=>a.minutes-b.minutes);
  if (preference==="Cheapest" && new Set(routes.map(route=>route.currency)).size===1) routes.sort((a,b)=>a.fare-b.fare);
  function selectMode(next: TransportConsoleMode) {
    setMode(next);setInternationalRail(false);setRailFallback(false);setCompare(false);setRailResults(false);setFromTerminal("");setToTerminal("");setTerminalError(false);
    if (next!=="pass") setRegion(regionFor(next));
  }

  return <>
    <section id="journey-search" aria-labelledby="transport-console-title" className={panel+" relative min-w-0 scroll-mt-24 p-4 sm:p-7"}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="transport-console-title" className={headingClass+" text-xl font-semibold sm:text-2xl"}>Find your journey</h2>
        <a href="#route-explorer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--text)] underline-offset-4 hover:underline">Explore routes <ArrowRight size={16}/></a>
      </div>
      {!fixedMode&&!railOnly&&<div role="group" aria-label="Transport mode" className="flex flex-wrap gap-2">
        {transportModes.map(([value,label])=>{
          const Icon=icons[value];
          return <button type="button" key={value} disabled={!ready} aria-pressed={mode===value} className={pill(mode===value)} onClick={()=>selectMode(value)}><Icon size={16} aria-hidden="true"/>{label}</button>;
        })}
      </div>}
      {invalid&&<p role="alert" className="mt-4 text-sm text-[var(--text)]">Check the cities, travel date and passenger count, then try again.</p>}
      {mode==="train"&&<div role="group" aria-label="Rail search region" className="mt-3 flex flex-wrap gap-2"><button type="button" aria-pressed={!internationalRail} className={pill(!internationalRail)} onClick={()=>setInternationalRail(false)}>India · exact stations</button><button type="button" aria-pressed={internationalRail} className={pill(internationalRail)} onClick={()=>setInternationalRail(true)}>Worldwide rail</button></div>}
      {mode==="train"&&internationalRail?<InternationalRailSearch initialFrom={from} initialTo={to} initialDate={date} initialPeople={people} fallback={railFallback}/>:mode==="pass" ? <a href="#rail-passes" className="gth-btn-gold mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl px-4 font-semibold">Compare rail passes <ArrowRight size={18}/></a> :
        <form action="/go/transport/reserve" method="GET" className="mt-5" onChange={()=>{if(railFallback)setRailFallback(false);if(railResults)setRailResults(false);setTerminalError(false);}}
          onSubmit={event=>{
            if(mode==="train"){
              event.preventDefault();
              const choice=railBookingChoices({from,to,date,people},undefined,stations);
              // Only the existing reviewed station-pair mapping can produce a
              // train-only partner URL. Other pairs keep official options inline.
              if(choice?.partner){window.location.assign(choice.partner);return;}
              setRailFallback(false);
              setRailResults(true);
              return;
            }
            if(!isTerminalMode(mode)||(!fromTerminal&&!toTerminal))return;
            event.preventDefault();
            const href=terminalSearchHref({mode,fromCity:from,toCity:to,fromTerminal,toTerminal,date,people});
            if(href)window.location.assign(href);else setTerminalError(true);
          }}>
          {railFallback&&mode==="train"&&<p role="status" className="mb-3 text-sm leading-6 text-[var(--text-soft)]">Your journey is still selected. Check the rail booking options below.</p>}
          <input type="hidden" name="mode" value={mode}/>
          {mode==="train"&&<input type="hidden" name="railSearch" value="1"/>}
          <input type="hidden" name="people" value={people}/>
          {(requestedCurrency||requestedLocale)&&<p className="mb-3 text-xs text-[var(--text-soft)]" role="status">Requested preferences: {[requestedCurrency,requestedLocale].filter(Boolean).join(" · ")}. Confirm supported currency and language with the transport provider before booking.</p>}
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] items-end gap-2 lg:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)_minmax(0,.8fr)_auto] lg:gap-3">
            <label className="grid min-w-0 gap-2 text-sm font-semibold">From
              {mode==="train"?<RailStationInput name="from" label="Departure railway station" value={from} onValue={setFrom} stations={stations} className={field}/>:<GroundCityInput name="from" value={from} onValue={value=>{setFrom(value);setFromTerminal("");}} placeholder="Origin city" className={field}/>}
            </label>
            <button type="button" aria-label="Swap origin and destination" onClick={()=>{setFrom(to);setTo(from);setRailResults(false);setRailFallback(false);setFromTerminal("");setToTerminal("");setTerminalError(false);}} className={outline+" h-12 rounded-xl px-0"}><ArrowLeftRight size={18} aria-hidden="true"/></button>
            <label className="grid min-w-0 gap-2 text-sm font-semibold">To
              {mode==="train"?<RailStationInput name="to" label="Arrival railway station" value={to} onValue={setTo} stations={stations} className={field}/>:<GroundCityInput name="to" value={to} onValue={value=>{setTo(value);setToTerminal("");}} placeholder="Destination city" className={field}/>}
            </label>
            <label className="col-span-3 grid min-w-0 gap-2 text-sm font-semibold sm:col-span-2 lg:col-span-1">Departure
              <input type="date" name="date" value={date} onChange={e=>setDate(e.target.value)} min={date?localDate():undefined} required className={field}/>
            </label>
            <div className="col-span-3 grid gap-2 text-sm font-semibold sm:col-span-1">
              <span id="transport-passengers">Passengers</span>
              <div role="group" aria-labelledby="transport-passengers" className="flex h-12 w-fit items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                <button type="button" aria-label="Remove passenger" disabled={people===1} onClick={()=>setPeople(n=>Math.max(1,n-1))} className="gth-btn grid size-10 place-items-center rounded-lg disabled:opacity-50"><Minus size={16}/></button>
                <output className="min-w-9 text-center tabular-nums" aria-live="polite">{people}</output>
                <button type="button" aria-label="Add passenger" disabled={people===8} onClick={()=>setPeople(n=>Math.min(8,n+1))} className="gth-btn grid size-10 place-items-center rounded-lg disabled:opacity-50"><Plus size={16}/></button>
              </div>
            </div>
          </div>
          {isTerminalMode(mode)&&<fieldset className="mt-4 grid min-w-0 gap-3 rounded-xl border border-[var(--border)] p-3 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold">{mode==="bus"?"Bus stops":"Ferry piers"} (optional)</legend>
            <div className="grid min-w-0 gap-2">
              <label className="text-sm" htmlFor={terminalId+"-from"}>Boarding {mode==="bus"?"stop":"pier"}</label>
              <select id={terminalId+"-from"} disabled={!ready} value={fromTerminal} onChange={event=>setFromTerminal(event.target.value)} className={field}>
                <option value="">Any verified departure terminal in the city</option>
                {fromStops.map(stop=><option key={stop.id} value={stop.id}>{stop.name}</option>)}
              </select>
            </div>
            <div className="grid min-w-0 gap-2">
              <label className="text-sm" htmlFor={terminalId+"-to"}>Arrival {mode==="bus"?"stop":"pier"}</label>
              <select id={terminalId+"-to"} disabled={!ready} value={toTerminal} onChange={event=>setToTerminal(event.target.value)} className={field}>
                <option value="">Any verified arrival terminal in the city</option>
                {toStops.map(stop=><option key={stop.id} value={stop.id}>{stop.name}</option>)}
              </select>
            </div>
            <p className="text-xs leading-5 text-[var(--text-soft)] sm:col-span-2">Exact terminal booking searches are available on reviewed routes. Leave both blank for a city-to-city search. Confirm your boarding stop with the operator.</p>
            {terminalError&&<div role="alert" className="text-sm sm:col-span-2"><p>No verified booking link for this terminal pair. Select another pair, or intentionally search by city.</p><button type="button" className="gth-btn mt-2 min-h-11 px-3" onClick={()=>{setFromTerminal("");setToTerminal("");setTerminalError(false);}}>Use city-to-city search</button></div>}
          </fieldset>}
          <div aria-label="Quick dates" role="group" className="mt-3 flex flex-wrap gap-2">
            {["Today","Tomorrow","Weekend"].map(label=><button key={label} type="button" aria-pressed={Boolean(date)&&date===dateChoice(label)} onClick={()=>setDate(dateChoice(label))} className={pill(Boolean(date)&&date===dateChoice(label))}>{label}</button>)}
          </div>
          <div className="mt-4 flex flex-col items-stretch gap-3 border-t border-[var(--border)] pt-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
            <div role="group" aria-label="Route preferences" className="order-2 flex flex-wrap gap-2 lg:order-none">
              {preferences.map(item=><button key={item} type="button" aria-pressed={preference===item} onClick={()=>setPreference(current=>current===item?null:item)} className={pill(preference===item)}>{item}</button>)}
            </div>
            <div className="grid w-full gap-2 lg:w-auto">
              <button type="submit" disabled={!ready} formAction={mode==="train"?"/go/transport/search":undefined} className="gth-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold">{mode==="transfer"?"Find Transfers":mode==="bus"?"Find Buses":mode==="ferry"?"Find Ferries":"Find Trains"} <ArrowRight size={17}/></button>
              {enableComparison&&mode!=="train"&&!fromTerminal&&!toTerminal&&<button type="button" disabled={!ready} aria-expanded={compare} className={outline} onClick={()=>setCompare(current=>!current)}>{compare?"Hide journey options":"Compare journey options"}</button>}
            </div>
          </div>
          {mode==="train"&&(railResults||railFallback)&&<RailBookingOptions from={from} to={to} date={date} people={people} stations={stations}/>}
          {enableComparison&&compare&&!fromTerminal&&!toTerminal&&<TransportComparison mode={mode} from={from} to={to} date={date} people={people}/>}
          {mode==="train"?<p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">Type a city, station name or code, then choose an exact station. The current station picker covers the Indian Railways directory. <a href="https://www.irctc.co.in/nget" target="_blank" rel="noopener noreferrer" className="underline">Search other Indian stations on IRCTC</a>. For other countries, see the <a href="#route-explorer" className="underline">international rail guides</a>.</p>:<p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">Confirm your journey details and final fare before payment. For cities with similar names, include the country code (e.g. London, GB). Powered by 12Go for supported Asian routes.</p>}
        </form>}
    </section>

    <section id="route-explorer" aria-labelledby="route-explorer-title" className="scroll-mt-24 py-10 sm:py-14">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="route-explorer-title" className={headingClass+" text-2xl font-semibold sm:text-3xl"}>Explore popular routes</h2>
          <p className="mt-2 text-sm text-[var(--text-soft)]">Published reference fares and typical journey times. Check live prices for your date.</p>
        </div>
        <div role="group" aria-label="Route regions" className="flex flex-wrap gap-2">
          {transportRegions.map(item=><button key={item} type="button" aria-pressed={region===item} onClick={()=>setRegion(item)} className={pill(region===item)}>{item}</button>)}
        </div>
      </div>
      {preference==="Cheapest"&&new Set(routes.map(route=>route.currency)).size>1&&<p className="mb-3 text-sm text-[var(--text-soft)]">Fares are shown in their original currencies.</p>}
      {!routes.length&&<p className={panel+" p-5 text-sm"}>No featured routes in this region match your preference. <button type="button" onClick={()=>setPreference(null)} className="font-semibold underline underline-offset-4">Clear preference</button></p>}
      <div className="grid gap-4 md:grid-cols-2">
        {routes.map(route=>{
          const Icon=icons[route.mode];
          return <article key={route.source} className={panel+" flex min-w-0 flex-col p-5 sm:p-6"}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold"><Icon size={15} aria-hidden="true"/>{modeLabel[route.mode]}</span>
              <span className="inline-flex items-center gap-1.5 text-sm text-[var(--text-soft)]"><Clock3 size={16} aria-hidden="true"/>About {duration(route.minutes)}</span>
            </div>
            <h3 aria-label={route.from+" to "+route.to} className={headingClass+" flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold sm:text-xl"}>{route.from}<ArrowRight size={18} aria-hidden="true" className="text-[var(--gold)]"/>{route.to}</h3>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-[var(--border)] pt-4">
              <div>
                <p className="text-xs text-[var(--text-soft)]">Estimated from</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{new Intl.NumberFormat("en-IN",{style:"currency",currency:route.currency,maximumFractionDigits:0}).format(route.fare)}</p>
                <a className="text-xs text-[var(--text-soft)] underline underline-offset-4" href={route.source} target="_blank" rel="noopener noreferrer">Fare reference</a>
              </div>
              <button type="button" className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold" onClick={()=>{
                const params=new URLSearchParams({mode:route.mode,from:route.from,to:route.to,date:date||localDate(),people:String(people)});
                if(route.mode==="train"&&route.region==="India"){
                  // City cards are hints, not exact station identities.
                  const railPath=fixedMode&&window.location.pathname.startsWith("/transport/book/")?window.location.pathname:fixedMode?"/transport":window.location.pathname==="/app/train"?"/app/train":"/train";
                  window.location.assign(railPath+"?"+params.toString()+"#journey-search");
                }
                else window.location.assign("/go/transport/reserve?"+params.toString());
              }}>Check Live Seats <ArrowRight size={16}/></button>
            </div>
          </article>;
        })}
      </div>
    </section>

    <section id="rail-passes" aria-labelledby="rail-passes-title" className="scroll-mt-24 border-y border-[var(--border)] py-9 sm:py-12">
      <h2 id="rail-passes-title" className={headingClass+" text-2xl font-semibold sm:text-3xl"}>Global Rail Passes</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {railPasses.map(pass=><article key={pass.id} className={panel+" flex flex-col p-5"}>
          <Ticket size={23} aria-hidden="true" className="text-[var(--gold)]"/>
          <p className="mt-3 text-xs text-[var(--text-soft)]">{pass.region}</p>
          <h3 className={headingClass+" mt-1 text-lg font-semibold"}>{pass.name}</h3>
          <p className="mb-4 mt-2 flex-1 text-sm leading-6 text-[var(--text-soft)]">{pass.note}</p>
          <a href={"/go/transport/reserve?pass="+pass.id} rel="sponsored" className="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold">View pass <ArrowRight size={16}/></a>
        </article>)}
      </div>
    </section>

    <ul aria-label="Booking partner benefits" className="grid grid-cols-2 gap-3 py-8 md:grid-cols-4">
      {trust.map(({Icon,title,detail})=><li key={title} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 sm:p-5">
        <Icon className="text-[var(--gold)]" size={21} aria-hidden="true"/>
        <p className="mt-2 text-sm font-semibold">{title}</p>
        <p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{detail}</p>
      </li>)}
    </ul>
    <section aria-labelledby="transport-faq" className="pb-10">
      <h2 id="transport-faq" className={headingClass+" mb-4 text-2xl font-semibold"}>Booking FAQs</h2>
      <div className="grid gap-3">
        {faqs.map(([question,answer])=><details key={question} className="group rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
          <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 font-semibold">{question}<ChevronDown size={17} aria-hidden="true" className="shrink-0 group-open:rotate-180"/></summary>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--text-soft)]">{answer}</p>
        </details>)}
      </div>
      <p className="mt-5 text-xs leading-5 text-[var(--text-soft)]">Some links earn GTH PRO a referral commission. <Link href="/affiliate-disclosure" className="underline underline-offset-4">Affiliate disclosure</Link></p>
    </section>
  </>;
}
