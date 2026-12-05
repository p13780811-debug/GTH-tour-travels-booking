"use client";
import {useEffect,useState} from "react";
import {cleanLinkPlace,linkDate} from "@/lib/router/deepLinkFactory";

type Journey = {from:string;to:string;date:string;people:string};
export default function PlannedAirportTransfer(){
 const [journey,setJourney]=useState<Journey|null>(null);
 const [status,setStatus]=useState("");
 useEffect(()=>{
   const params = new URLSearchParams(window.location.search);
   if(["from","to","date","people"].some(key=>params.getAll(key).length!==1))return;
   const from=cleanLinkPlace(params.get("from"),80),to=cleanLinkPlace(params.get("to"),80);
   const date=params.get("date")!,people=params.get("people")!;
   if(from&&to&&from!==to&&Number.isFinite(linkDate(date))&&/^[1-8]$/.test(people))setJourney({from,to,date,people});
 },[]);
 if(!journey)return null;
 return <section id="planned-transfer" aria-labelledby="planned-transfer-title" className="gth-glass mb-6 scroll-mt-24 rounded-xl border border-[var(--border)] p-4">
   <h2 id="planned-transfer-title" className="text-lg font-semibold">Your planned airport transfer</h2>
   <p className="mt-2 break-words text-sm">{journey.from} → {journey.to} · <time dateTime={journey.date}>{journey.date}</time> · {journey.people} traveller(s)</p>
   <p className="mt-1 text-sm text-[var(--text-soft)]">The provider still needs to confirm coverage and pricing. Not all provider forms accept prefilled details; keep this plan visible or copy it before opening a provider.</p>
   <div className="mt-3 flex flex-wrap gap-3">
     <a className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4" href="#transfer-provider-heading">Compare transfer providers</a>
     <button className="gth-btn min-h-11 px-4" type="button" onClick={async()=>{
       try {await navigator.clipboard.writeText(journey.from+" → "+journey.to+" · "+journey.date+" · "+journey.people+" traveller(s)");setStatus("Transfer details copied.");}
       catch {setStatus("You can select and copy the transfer details above.");}
     }}>Copy transfer details</button>
   </div>
   <p className="text-sm" role="status">{status}</p>
 </section>;
}
