"use client";

import {useState} from "react";
import Link from "next/link";
import {ArrowRight,Search} from "lucide-react";
import AppText from "./AppText";
import useAppDisplay from "./useAppDisplay";
import {APP_TEXT} from "@/lib/mobile/display-preferences";

const tabs=[{id:"all",label:"All"},{id:"hotel",label:"Hotels"},{id:"flight",label:"Flights"},{id:"ticket",label:"Stadiums"},{id:"property",label:"Real Estate"},{id:"tender",label:"Tenders"}] as const;

/** Existing validated search engine owns routing; no speculative supplier reads. */
export default function AppCommandSearch(){
 const [category,setCategory]=useState<typeof tabs[number]["id"]>("all");
 const {language}=useAppDisplay();
 const hint=category==="hotel"?"City or hotel name":category==="flight"?"Find flights; select route and dates next":category==="ticket"?"Venue, team or event":category==="property"?"City, project or property":category==="tender"?"Opportunity or industry":APP_TEXT[language].placeholder;
 return <section id="ecosystem-search" aria-labelledby="ecosystem-search-title" className="gth-app-search gth-glass rounded-2xl border border-[var(--border)] p-4">
  <div className="flex items-center justify-between gap-2"><h2 id="ecosystem-search-title" className="text-sm! font-semibold!"><AppText id="ask"/></h2><Search size={17} aria-hidden="true" className="text-[var(--text-soft)]"/></div>
  <div role="group" aria-label="Search service" className="mt-2 flex gap-2 overflow-x-auto pb-2">{tabs.map(tab=><button key={tab.id} type="button" aria-pressed={category===tab.id} onClick={()=>setCategory(tab.id)} className={(category===tab.id?"gth-btn":"gth-glass")+" min-h-11 shrink-0 rounded-full px-3 text-xs font-semibold"}>{tab.label}</button>)}<Link href="/app/services/transfers" prefetch={false} className="gth-glass inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-xs font-semibold">Transport</Link></div>
  <form action="/app/search" method="get" role="search" aria-label="GTH PRO Home search" className="mt-2 flex min-w-0 items-center gap-2">
   <label htmlFor="ecosystem-universal-keyword" className="sr-only">What would you like to find?</label><input id="ecosystem-universal-keyword" aria-label="What would you like to find?" type="search" name="q" minLength={2} maxLength={70} required autoComplete="off" placeholder={hint} className="h-11 min-w-0 flex-1 rounded-full bg-[var(--bg)] px-3 text-base text-[var(--text)]"/>
   <input type="hidden" name="category" value={category}/><button type="submit" aria-label="Search GTH PRO" className="gth-btn-gold inline-flex size-11 shrink-0 items-center justify-center"><ArrowRight size={20} aria-hidden="true"/></button>
  </form>
 </section>;
}
