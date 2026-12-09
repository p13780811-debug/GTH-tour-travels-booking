"use client";
import {useEffect,useState} from "react";
import ConnectedGroundSearch from "./ConnectedGroundSearch";
import {readTransportMarketplace,type JourneyContext} from "@/lib/travel/transport-marketplace-context";
import type {GroundMode} from "@/lib/travel/connected-transport-search";
export default function ConnectedGroundWorkspace({mode}:{mode:GroundMode}){
 const initial=readTransportMarketplace({});
 const [journey,setJourney]=useState<JourneyContext>(initial.journey),[worldwide,setWorldwide]=useState(false);
 useEffect(()=>{const q=Object.fromEntries(new URLSearchParams(window.location.search));setJourney(readTransportMarketplace(q).journey);setWorldwide(q.railRegion==="worldwide"||Boolean(q.from&&!q.from.startsWith("IN-")&&q.to&&!q.to.startsWith("IN-")));},[]);
 return <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6" aria-label="Journey search"><h2 className="mb-3 text-xl font-bold">Find your journey</h2>
 {mode==="train"&&<div role="group" aria-label="Rail search region" className="mb-3 flex flex-wrap gap-2">{[false,true].map(value=><button key={String(value)} type="button" aria-pressed={worldwide===value} className={(worldwide===value?"gth-btn-gold ring-2 ring-[var(--gold)]":"border border-[var(--border)] bg-[var(--card)]")+" min-h-11 rounded-xl px-3 text-sm font-semibold"} onClick={()=>{if(worldwide!==value){setWorldwide(value);setJourney(old=>({...old,from:"",to:""}));}}}>{value?"Worldwide rail":"India · exact stations"}</button>)}</div>}
 <ConnectedGroundSearch key={mode+":"+worldwide} mode={mode} journey={journey} onChange={(key,value)=>setJourney(old=>({...old,[key]:value}))} worldwide={worldwide} today={initial.today} latest={initial.latest}/></section>;
}
