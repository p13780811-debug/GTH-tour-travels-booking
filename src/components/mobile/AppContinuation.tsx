"use client";
import {useEffect,useMemo,useState,useSyncExternalStore} from "react";
import Link from "next/link";
import {ArrowUpRight,Bookmark,History,X} from "lucide-react";
import {APP_CONTINUE_KEY,APP_CONTINUE_EVENT,parseContinuation} from "@/lib/mobile/continuation";
import {useAppExperience,plainTap} from "./AppExperienceProvider";
export {rememberContinuation} from "@/lib/mobile/continuation";
import useAppDisplay from "./useAppDisplay";
import useAppResearch from "./useAppResearch";

function subscribe(change:()=>void){window.addEventListener(APP_CONTINUE_EVENT,change);window.addEventListener("storage",change);return ()=>{window.removeEventListener(APP_CONTINUE_EVENT,change);window.removeEventListener("storage",change);};}
function snapshot(){try{return localStorage.getItem(APP_CONTINUE_KEY);}catch{return null;}}
export default function AppContinueStrip(){
 const raw=useSyncExternalStore(subscribe,snapshot,()=>null),entry=useMemo(()=>parseContinuation(raw),[raw]);
 const {items}=useAppResearch(),experience=useAppExperience();
 if(!entry)return null;
 return <aside aria-label="Continue exploring on this device" className="sticky top-14 z-30 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-1">
  <div className="mx-auto flex max-w-6xl items-center gap-2">
   <History size={15} className="shrink-0 text-[var(--gold)]" aria-hidden="true"/>
   <Link href={entry.href} prefetch={false} onClick={event=>{if(plainTap(event)&&entry.href.startsWith("/app?")&&experience){const params=new URLSearchParams(entry.href.split("?")[1]),purpose=params.get("mission");if(purpose==="stay"||purpose==="matchday"||purpose==="business"){event.preventDefault();experience.mission(purpose,{city:params.get("city")||"",country:params.get("country")||"",source:"selected"});}}}} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-xs font-semibold"><span className="line-clamp-2">Continue · {entry.title}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden="true"/></Link>
   {items.length>0&&<Link href="/app/board" prefetch={false} aria-label={`${items.length} saved research records`} className="inline-flex min-h-11 items-center gap-1 px-1 text-xs"><Bookmark size={14} aria-hidden="true"/>{items.length}</Link>}
   <button type="button" aria-label="Dismiss recent exploration" className="inline-flex size-11 shrink-0 items-center justify-center" onClick={()=>{try{localStorage.removeItem(APP_CONTINUE_KEY);window.dispatchEvent(new Event(APP_CONTINUE_EVENT));}catch{}}}><X size={16} aria-hidden="true"/></button>
  </div>
 </aside>;
}
export function AppWelcomeLine(){
 const {currency}=useAppDisplay(),[greeting,setGreeting]=useState("Welcome");
 useEffect(()=>{const update=()=>{const hour=new Date().getHours();setGreeting(hour<12?"Good morning":hour<18?"Good afternoon":"Good evening");};update();document.addEventListener("visibilitychange",update);return ()=>document.removeEventListener("visibilitychange",update);},[]);
 let symbol=currency;try{symbol=new Intl.NumberFormat("en",{style:"currency",currency,currencyDisplay:"narrowSymbol"}).formatToParts(0).find(part=>part.type==="currency")?.value||currency;}catch{}
 return <span data-app-greeting className="mb-1 block text-[10px] leading-4 text-[var(--text-soft)]">{greeting} · Exploring in {currency} ({symbol})</span>;
}
