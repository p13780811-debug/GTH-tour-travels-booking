"use client";

import {useState} from "react";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import AppSmartIntents from "./AppSmartIntents";
import AppText from "./AppText";
import useAppDisplay from "./useAppDisplay";
import {APP_TEXT} from "@/lib/mobile/display-preferences";
import {APP_ACTION_FOCUS,APP_QUIET_PILL} from "@/lib/mobile/presentation";

const tabs=[{id:"all",label:"All"},{id:"hotel",label:"Hotels"},{id:"flight",label:"Flights"},{id:"ticket",label:"Stadiums"},{id:"property",label:"Real Estate"},{id:"tender",label:"Tenders"}] as const;

/** Existing validated search engine owns routing; no speculative supplier reads. */
export default function AppCommandSearch(){
 const [suggestions,setSuggestions]=useState(false);
 const [category,setCategory]=useState<typeof tabs[number]["id"]>("all");
 const {language}=useAppDisplay();
 const hint=category==="hotel"?"City or hotel name":category==="flight"?"Find flights; select route and dates next":category==="ticket"?"Venue, team or event":category==="property"?"City, project or property":category==="tender"?"Opportunity or industry":APP_TEXT[language].placeholder;
 return <><section id="ecosystem-search" aria-labelledby="ecosystem-search-title" className="gth-app-search gth-glass overflow-visible! rounded-2xl! border! border-[var(--border)]! bg-[var(--card)]! bg-none! p-2 shadow-[var(--shadow)]!">
  <h2 id="ecosystem-search-title" className="text-sm! font-semibold!"><AppText id="ask"/></h2>
  <div role="group" aria-label="Search service" className="flex snap-x snap-mandatory gap-2 overflow-x-auto py-1 scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{tabs.map(tab=><button key={tab.id} type="button" aria-pressed={category===tab.id} onClick={()=>setCategory(tab.id)} className={(category===tab.id?"gth-btn "+APP_ACTION_FOCUS:APP_QUIET_PILL)+" min-h-11! min-w-0 shrink-0 basis-[calc((100%_-_1rem)/3)] snap-start sm:min-w-20 sm:basis-auto rounded-full! px-2! text-[10px]! font-semibold whitespace-nowrap min-[360px]:text-[11px]!"}>{tab.label}</button>)}<Link href="/app/services/transfers" prefetch={false} className={APP_QUIET_PILL+" inline-flex min-h-11 min-w-0 shrink-0 basis-[calc((100%_-_1rem)/3)] snap-start sm:min-w-20 sm:basis-auto items-center justify-center px-2 text-[11px] font-semibold whitespace-nowrap"}>Transport</Link></div>
  <form action="/app/search" method="get" role="search" aria-label="GTH PRO Home search" className="mt-1 flex min-w-0 items-center gap-2">
   <label htmlFor="ecosystem-universal-keyword" className="sr-only">What would you like to find?</label><input id="ecosystem-universal-keyword" aria-label="What would you like to find?" type="search" onFocus={()=>setSuggestions(true)} name="q" minLength={2} maxLength={70} required autoComplete="off" placeholder={hint} className="h-11 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"/>
   <input type="hidden" name="category" value={category}/><button type="submit" aria-label="Search GTH PRO" className={"gth-btn-gold "+APP_ACTION_FOCUS+" inline-flex size-11 min-h-11! shrink-0 items-center justify-center p-0!"}><ArrowRight size={20} aria-hidden="true"/></button>
  </form>
 </section><AppSmartIntents expanded={suggestions} onToggle={()=>setSuggestions(value=>!value)}/></>;
}
