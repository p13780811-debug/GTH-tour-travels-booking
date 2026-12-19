"use client";
import {useEffect,useRef,useState} from "react";
import {Hotel,Compass,Ticket,Plane,CarFront,BusFront} from "lucide-react";
import RailStationInput from "./RailStationInput";
import GroundCityInput from "./GroundCityInput";
import {groundHotelHref,groundAlternatives,type GroundIntent,connectedGroundPlan,type GroundMode,type GroundPlan} from "@/lib/travel/connected-transport-search";
import {transportTerminals} from "@/lib/travel/transport-terminals";
import {railStationSeeds,railStationIndexPath,readRailStationIndex,type RailStation} from "@/lib/travel/rail-stations";
import type {JourneyContext} from "@/lib/travel/transport-marketplace-context";
const field="block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
const action="gth-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold";
function MissingRoute({intent,onEdit}:{intent:GroundIntent;onEdit:()=>void}){
 const terminal=Boolean(intent.fromTerminal||intent.toTerminal);
 const alternatives=groundAlternatives(intent);
 return <div className="mt-3 space-y-3">
  <p role="status" className="text-sm">{terminal
    ?"Choose a matching pair of stops or clear both stops to search by city."
    :"We don’t have a direct "+intent.mode+" booking for this route. "+(intent.mode==="ferry"?"Try the departure and arrival ports.":"Try different departure and arrival stops.")}</p>
  <div className="flex flex-wrap gap-2">
   <button type="button" className={action} onClick={onEdit}>{terminal?"Clear stops and edit route":"Edit route"}</button>
   {alternatives.map(option=><a key={option.mode} href={option.target} target="_blank"
    rel={option.official?"noopener noreferrer":"noopener noreferrer sponsored"} className={action}>
    {option.mode==="train"&&option.official?"Search official Indian Railways":"Check "+option.mode+" options"}
   </a>)}
  </div>
  {alternatives.some(option=>!option.prefilled)&&<p className="text-sm text-[var(--text-soft)]">Enter your journey details on the alternative booking site.</p>}
 </div>;
}
function Arrival({plan,currency,intent,onEdit}:{plan:GroundPlan;currency:string;intent:GroundIntent;onEdit:()=>void}){
 const q=new URLSearchParams({city:plan.city,country:plan.country,...(currency?{currency}:{})});
 const hotel=groundHotelHref(plan.city,plan.country,plan.date,plan.people,currency);
 const services=[{name:"Hotels",Icon:Hotel,href:hotel},{name:"Tours",Icon:Compass,href:"/tours?"+q},{name:"Activities & attractions",Icon:Ticket,href:"/activities?"+q},{name:"Airport explorer",Icon:Plane,href:"/travel/airports"},{name:"Transfers",Icon:CarFront,href:"/transport?"+new URLSearchParams({mode:"transfer",to:plan.city+", "+plan.country})},{name:"Local transport",Icon:BusFront,href:"/mobility"}];
 return <section data-gth-ground-result="true" aria-label="Selected journey" className="mt-5 space-y-4">
 <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><h3 className="text-lg font-bold">{plan.from} → {plan.to}</h3><p className="text-sm">{plan.date} · {plan.people} {plan.people==="1"?"traveller":"travellers"}</p>
 {plan.target?<><p role="status" className="mt-2 text-sm">Check seats and fares on the selected booking site.</p>{!plan.prefilled&&!plan.note&&<p className="text-sm">Re-enter your selected route, dates and travellers on the booking site.</p>}<a href={plan.target} target="_blank" rel={(plan.provider==="official-ferry"||plan.provider==="irctc")?"noopener noreferrer":"noopener noreferrer sponsored"} className={action+" mt-2"}>{plan.provider==="official-ferry"?"Open official ferry booking":plan.provider==="irctc"?"Search official Indian Railways":"Open booking search"}</a></>:<MissingRoute intent={intent} onEdit={onEdit}/>}
 {plan.target&&plan.note&&<p className="mt-2 text-sm text-[var(--text-soft)]">{plan.note}</p>}
 {plan.official&&plan.provider!=="irctc"&&<a href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noopener noreferrer" className={action+" mt-2"}>Official railway · enter journey again</a>}</div>
 {plan.target&&plan.city&&<section data-gth-arrival-city={plan.city} aria-label="Arrival destination services" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><h3 className="text-lg font-bold">Explore {plan.city}</h3><p className="mb-3 text-sm text-[var(--text-soft)]">Related destination searches. Confirm actual arrival and stay dates.</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{services.filter(service=>service.href).map(({name,Icon,href})=><a key={name} href={href!} className={action}><Icon size={18} aria-hidden="true"/>{name}</a>)}</div></section>}
 </section>;
}
export default function ConnectedGroundSearch({mode,journey,onChange,worldwide=false,today,latest}:{mode:GroundMode;journey:JourneyContext;onChange:(key:keyof JourneyContext,value:string)=>void;worldwide?:boolean;today:string;latest:string}){
 const [stations,setStations]=useState<readonly RailStation[]>(railStationSeeds),[result,setResult]=useState<{plan:GroundPlan;intent:GroundIntent}|null>(null),[error,setError]=useState("");
 const form=useRef<HTMLFormElement>(null);
 const india=mode==="train"&&!worldwide;
 const [fromTerminal,setFromTerminal]=useState(""),[toTerminal,setToTerminal]=useState("");
 const fromStops=mode!=="train"?transportTerminals(mode,journey.from):[],toStops=mode!=="train"?transportTerminals(mode,journey.to):[];
 useEffect(()=>{if(!india)return;const c=new AbortController();void fetch(railStationIndexPath,{signal:c.signal}).then(r=>r.ok?r.json():null).then(v=>{if(!c.signal.aborted)setStations(readRailStationIndex(v));}).catch(()=>{});return()=>c.abort();},[india]);
 useEffect(()=>{setResult(null);setError("");},[journey.from,journey.to,journey.date,journey.people,mode,worldwide]);
 const change=(key:keyof JourneyContext,value:string)=>{setResult(null);setError("");if(key==="from")setFromTerminal("");if(key==="to")setToTerminal("");onChange(key,value);};
 return <div id="journey-search" data-gth-connected-ground-search="true"><form ref={form} method="GET" action="/go/transport/marketplace-search" onSubmit={event=>{
 event.preventDefault();const input={mode,from:journey.from,to:journey.to,date:journey.date,people:journey.people,...(fromTerminal?{fromTerminal}:{}),...(toTerminal?{toTerminal}:{}),...(journey.currency?{currency:journey.currency}:{})};
 const plan=connectedGroundPlan(input,new Date(),stations);if(!plan){setResult(null);setError("Choose two different locations from the suggestions, or include a country code such as Howrah, IN. Check the departure date.");return;}
 setError("");setResult({plan,intent:input});
 if(plan.target){const q=new URLSearchParams(input);window.open(plan.target.startsWith("/")?"/go/transport/marketplace-search?"+q:plan.target,"_blank","noopener,noreferrer");}
 }} className="grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_.65fr_auto]">
 <input type="hidden" name="mode" value={mode}/>
 <label className="min-w-0 space-y-1 text-xs font-semibold">From{india?<RailStationInput name="from" label="Departure railway station" value={journey.from} onValue={v=>change("from",v)} stations={stations} className={field}/>:<GroundCityInput mode={mode} onTerminal={setFromTerminal} name="from" value={journey.from} onValue={v=>change("from",v)} placeholder="Origin city, country" className={field}/>}</label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Destination{india?<RailStationInput name="to" label="Arrival railway station" value={journey.to} onValue={v=>change("to",v)} stations={stations} className={field}/>:<GroundCityInput mode={mode} onTerminal={setToTerminal} name="to" value={journey.to} onValue={v=>change("to",v)} placeholder="Destination city, country" className={field}/>}</label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Departure date<input type="date" required name="date" min={today} max={latest} value={journey.date} onChange={e=>change("date",e.target.value)} className={field}/></label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Travellers<select name="people" value={journey.people} onChange={e=>change("people",e.target.value)} className={field}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
 {(fromStops.length>0||toStops.length>0)&&<div className="grid gap-3 sm:col-span-2 sm:grid-cols-2 lg:col-span-5">
 <label className="min-w-0 text-xs font-semibold">Boarding {mode==="bus"?"stop":"pier"}<select name="fromTerminal" className={field} value={fromTerminal} onChange={e=>{setFromTerminal(e.target.value);setResult(null);}}><option value="">Any verified city connection</option>{fromStops.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label className="min-w-0 text-xs font-semibold">Arrival {mode==="bus"?"stop":"pier"}<select name="toTerminal" className={field} value={toTerminal} onChange={e=>{setToTerminal(e.target.value);setResult(null);}}><option value="">Any verified city connection</option>{toStops.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>}
 <button type="submit" className="gth-btn-gold min-h-12 rounded-xl px-5 font-semibold">{mode==="train"?"Find Trains":mode==="bus"?"Find Buses":"Find Ferries"}</button></form>
 {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}{result&&<Arrival plan={result.plan} intent={result.intent} currency={journey.currency} onEdit={()=>{
   setResult(null);setFromTerminal("");setToTerminal("");
   form.current?.querySelector<HTMLInputElement>('input[name="from"]')?.select();
   form.current?.scrollIntoView({block:"center"});
 }}/>}</div>;
}
