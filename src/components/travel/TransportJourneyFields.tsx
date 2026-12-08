"use client";
import {useState} from "react";
import {CURRENCIES} from "@/lib/router/deepLinkFactory";
import type {JourneyContext,MarketplaceMode} from "@/lib/travel/transport-marketplace-context";
import GroundCityInput from "./GroundCityInput";

const field="mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
export default function TransportJourneyFields({journey,mode,today,latest,error}:{journey:JourneyContext;mode:MarketplaceMode;today:string;latest:string;error:string}){
  const [from,setFrom]=useState(journey.from),[to,setTo]=useState(journey.to);
  return <details open={Boolean(error)||undefined} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
    <summary className="cursor-pointer font-semibold">{journey.from&&journey.to?"Edit shared journey":"Set shared journey (optional)"}</summary>
    <p className="mt-2 text-xs leading-6 text-[var(--text-soft)]">Save your route, dates and traveller preferences once. They stay with you when switching transport categories; provider-owned forms may require confirmation.</p>
    <form method="GET" action="/transport#transport-workspace" className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <input type="hidden" name="mode" value={mode}/><input type="hidden" name="save" value="1"/>
      {journey.locale&&<input type="hidden" name="locale" value={journey.locale}/>}
      <label className="min-w-0 text-sm font-semibold">From<GroundCityInput name="from" value={from} onValue={setFrom} placeholder="City, country or exact IATA code" className={field}/></label>
      <label className="min-w-0 text-sm font-semibold">To<GroundCityInput name="to" value={to} onValue={setTo} placeholder="City, country or exact IATA code" className={field}/></label>
      <label className="min-w-0 text-sm font-semibold">Travel date<input type="date" required name="date" defaultValue={journey.date} min={today} max={latest} className={field}/></label>
      <label className="min-w-0 text-sm font-semibold">Return (optional)<input type="date" name="returnDate" defaultValue={journey.returnDate} min={today} max={latest} className={field}/></label>
      <label className="min-w-0 text-sm font-semibold">Travellers<select name="people" defaultValue={journey.people} className={field}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
      <label className="min-w-0 text-sm font-semibold">Currency preference<select name="currency" defaultValue={journey.currency} className={field}><option value="">Provider default</option>{CURRENCIES.map(code=><option key={code}>{code}</option>)}</select></label>
      <button type="submit" className="gth-btn-gold min-h-12 rounded-xl px-4 text-sm font-semibold sm:col-span-2 lg:col-span-3">Save journey</button>
    </form>
    {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
  </details>;
}
