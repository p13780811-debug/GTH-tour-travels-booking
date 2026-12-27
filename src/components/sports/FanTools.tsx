"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {filterStadiums,stadiums} from "@/lib/travel/stadiums";
import {matchReminder,savedVenues} from "@/lib/sports/fan";

const key="gth.sports.venues.v1";
const control="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm font-semibold text-[var(--text)]";
const slugs=stadiums.map(v=>v.slug);

export function ShareGuide({url,title}:{url:string;title:string}){
  const [result,setResult]=useState("");
  async function share(){
    const referral=url+"?utm_source=fan_share&utm_medium=referral&utm_campaign=match_day";
    setResult("");
    try {
      if(navigator.share){await navigator.share({title,url:referral});return;}
    }catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
    try {await navigator.clipboard.writeText(referral);setResult("Link copied");}
    catch {setResult(referral);}
  }
  return <div className="min-w-0">
    <button type="button" className={control} onClick={share} aria-label={"Share guide for "+title}>Share guide</button>
    <p role="status" className="select-all break-all text-xs">{result}</p>
  </div>;
}

export function CalendarButton({slug,title,start,url}:{slug:string;title:string;start:string;url:string}){
  const [expired,setExpired]=useState(false);
  function download(){
    const content=matchReminder(slug,title,start,url,new Date());
    if(!content){setExpired(true);return;}
    const href=URL.createObjectURL(new Blob([content],{type:"text/calendar;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=href;link.download="gth-match.ics";link.click();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
  }
  return expired?<span role="status">Check the latest fixture date</span>:<button className={control} type="button" onClick={download}>Add to calendar</button>;
}

export function FanFinder({origin,scope}:{origin:string;scope?:"Cricket"|"Football"}){
  const [query,setQuery]=useState("");
  const [saved,setSaved]=useState<string[]>([]);
  const [temporary,setTemporary]=useState(false);
  const [onlySaved,setOnlySaved]=useState(false);
  useEffect(()=>{
    try {setSaved(savedVenues(localStorage.getItem(key),slugs));}
    catch {setTemporary(true);}
  },[]);
  function toggle(slug:string){
    const next=saved.includes(slug)?saved.filter(s=>s!==slug):[...saved,slug];
    setSaved(next);
    try {localStorage.setItem(key,JSON.stringify(next));}
    catch {setTemporary(true);}
  }
  const results=filterStadiums(stadiums,query,scope??"").filter(v=>!onlySaved||saved.includes(v.slug));
  return <div className="space-y-3">
    <label className="block text-sm font-semibold">Find your match-day city
      <input type="search" maxLength={80} value={query} onChange={e=>setQuery(e.target.value)}
        placeholder={scope==="Football"?"London or Old Trafford":"Mumbai or Melbourne"}
        className={control+" mt-2 block w-full min-w-0"}/>
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <button className={control} type="button" aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}>{onlySaved?"Show all":"Saved stadiums"}</button>
      <span role="status" className="text-sm">{results.length} {results.length===1?"guide":"guides"} · {temporary?"Saved for this tab":"Saved on this device"}</span>
    </div>
    <ul className="max-h-64 space-y-2 overflow-auto">
      {results.map(v=><li key={v.slug} className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2">
        <Link className="min-w-0 flex-1 basis-36 break-words py-2 font-semibold underline" prefetch={false} href={"/stadiums/"+v.slug}>{v.city} · {v.name}</Link>
        <button className={control} type="button" aria-pressed={saved.includes(v.slug)} aria-label={"Save "+v.name} onClick={()=>toggle(v.slug)}>{saved.includes(v.slug)?"Saved":"Save"}</button>
        <ShareGuide title={v.name} url={origin+"/stadiums/"+v.slug}/>
      </li>)}
    </ul>
    {!results.length&&<p>{onlySaved?"No saved stadiums match this search.":"Try another city, sport or stadium."}</p>}
  </div>;
}
