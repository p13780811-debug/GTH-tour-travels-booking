"use client";
import {useEffect,useState} from "react";
import GroundCityInput from "./GroundCityInput";
import TransportComparison from "./TransportComparison";
const field="mt-1 block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
export default function InternationalRailSearch({initialFrom,initialTo,initialDate,initialPeople,fallback}:{initialFrom:string;initialTo:string;initialDate:string;initialPeople:number;fallback:boolean}){
 const [from,setFrom]=useState(initialFrom),[to,setTo]=useState(initialTo),[date,setDate]=useState(initialDate),[people,setPeople]=useState(initialPeople),[compare,setCompare]=useState(fallback);
 useEffect(()=>{setFrom(initialFrom);setTo(initialTo);setDate(initialDate);setPeople(initialPeople);setCompare(fallback);},[initialFrom,initialTo,initialDate,initialPeople,fallback]);
 return <div className="mt-4">
  <p className="mb-3 text-sm text-[var(--text-soft)]">For international rail, choose cities and include their country codes. Select the precise stations on the booking provider. Indian railway stations are available in the India search.</p>
  <form action="/go/transport/reserve" method="GET" className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
   <input type="hidden" name="mode" value="train"/>
   <label className="min-w-0 text-sm font-semibold">From<GroundCityInput mode="train" name="from" value={from} onValue={v=>{setFrom(v);setCompare(false);}} placeholder="Origin city, country code" className={field}/></label>
   <label className="min-w-0 text-sm font-semibold">To<GroundCityInput mode="train" name="to" value={to} onValue={v=>{setTo(v);setCompare(false);}} placeholder="Destination city, country code" className={field}/></label>
   <label className="min-w-0 text-sm font-semibold">Departure<input type="date" name="date" required value={date} onChange={e=>{setDate(e.target.value);setCompare(false);}} className={field}/></label>
   <label className="min-w-0 text-sm font-semibold">Passengers<select name="people" value={people} onChange={e=>{setPeople(Number(e.target.value));setCompare(false);}} className={field}>{Array.from({length:8},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
   <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4"><button type="submit" name={fallback?"option":undefined} value={fallback?"alternative":undefined} className="gth-btn-gold min-h-12 px-5">{fallback?"Search alternative rail options":"Find trains"}</button><button type="button" className="gth-btn min-h-12 px-5" onClick={()=>setCompare(v=>!v)}>Compare journey options</button></div>
  </form>
  {fallback&&<p role="status" className="mt-3 text-sm">Your selected journey is retained. An exact partner checkout was not verified. Alternative search is discovery only; reconfirm stations, dates and passengers.</p>}
  {compare&&<TransportComparison mode="train" from={from} to={to} date={date} people={people}/>}
 </div>;
}
