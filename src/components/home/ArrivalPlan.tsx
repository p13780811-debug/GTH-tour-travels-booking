"use client";
import {useState} from "react";
import {HOTEL_DESTINATIONS,findHotelDestination} from "@/lib/travel/hotel-reviewed-destinations";
import {comparisonCurrencies} from "@/lib/flights/partner-comparison";
import {resolveHotelDates} from "@/lib/travel/hotel-routing";
import {arrivalTransfer,flightHref,gateway,stayHref,tourHref} from "./trip";
import {useTrip} from "./TripContext";


const hrefClass="inline-flex min-h-11 items-center underline";
const flights=[["BOM","CCU"],["CCU","DXB"],["DXB","BOM"]] as const;

export function DestinationActions({city,country}:{city:string;country:string}){
  const {trip}=useTrip();
  const airport=gateway(city,country);
  const href=airport&&flightHref(airport.code,"",trip);
  const stay=findHotelDestination(city,country);
  const booking=stay&&trip&&stayHref({...trip,city,country,airport:""});
  return <nav aria-label={city+" travel options"} className="flex flex-wrap gap-x-3 text-sm">
    {stay&&<a className={hrefClass} rel="sponsored noopener noreferrer" href={booking||"/hotels?"+new URLSearchParams({city,country,view:"booking"})}>Stays</a>}
    {href&&<a className={hrefClass} href={href}>Flights</a>}
    {airport&&<a className={hrefClass} href={"/travel/airports/"+airport.code.toLowerCase()}>Airport Guide</a>}
    {stay&&<a className={hrefClass} href={tourHref(city,trip?.currency)}>Things to Do</a>}
  </nav>;
}

export default function ArrivalPlan(){
  const {trip,save,temporary}=useTrip();
  const [late,setLate]=useState(false);
  const [error,setError]=useState("");
  const [sharing,setSharing]=useState(false);
  const airport=trip&&gateway(trip.city,trip.country);
  const transfer=trip&&arrivalTransfer(trip);
  const stay=trip&&stayHref(trip);
  const dates=trip||resolveHotelDates(undefined,undefined);
  const signature=trip?new URLSearchParams(trip).toString():"";
  return <section id="arrival-plan" className="mx-auto max-w-7xl px-4 py-6" aria-labelledby="arrival-heading">
    <h2 id="arrival-heading" className="text-2xl font-semibold">Plan my arrival</h2>
    <form key={signature} className="gth-glass mt-3 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      const [city,country]=String(data.get("place")).split("|");
      const place=findHotelDestination(city,country);
      const params=new URLSearchParams({city,country});
      for(const key of ["checkin","checkout","rooms","adults","currency"])params.set(key,String(data.get(key)));
      const code=gateway(city,country)?.code;
      if(code)params.set("airport",code);
      const ok=place&&save(params);
      setError(ok?"":"Check your destination, dates and room count. Each room needs an adult.");
      setSharing(false);
    }}>
      <label>Destination<select required name="place" className="gth-input w-full" defaultValue={trip?trip.city+"|"+trip.country:""}>
        <option value="">Choose a destination</option>
        {HOTEL_DESTINATIONS.map(([name,code])=><option key={name+code} value={name+"|"+code}>{name}, {code}</option>)}
      </select></label>
      <label>Arrival / check-in<input required type="date" className="gth-input w-full" name="checkin" defaultValue={dates.checkin}/></label>
      <label>Check-out<input required type="date" className="gth-input w-full" name="checkout" defaultValue={dates.checkout}/></label>
      <label>Adults<input required type="number" className="gth-input w-full" min="1" max="20" name="adults" defaultValue={trip?.adults||2}/></label>
      <label>Rooms<input required type="number" className="gth-input w-full" min="1" max="8" name="rooms" defaultValue={trip?.rooms||1}/></label>
      <label>Currency<select className="gth-input w-full" name="currency" defaultValue={trip?.currency||"INR"}>{comparisonCurrencies.map(c=><option key={c}>{c}</option>)}</select></label>
      <label><input type="checkbox" checked={late} onChange={e=>setLate(e.target.checked)}/> Late arrival</label>
      <button className="gth-btn gth-btn-gold" type="submit">Save trip</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {temporary&&<p role="status">Storage unavailable. Changes apply to this page only.</p>}
    {trip&&<article className="gth-glass mt-3 space-y-2 rounded-2xl px-4 py-4" aria-label="Saved trip">
      <h3 className="font-semibold">{trip.city}, {trip.country} · {trip.checkin} – {trip.checkout} · Adults {trip.adults} · Rooms {trip.rooms} · {trip.currency}</h3>
      <ol className="list-decimal pl-5">
        {airport&&<li><a className={hrefClass} href={"/travel/airports/"+airport.code.toLowerCase()}>{airport.code} airport guide</a> · {airport.name}. Confirm your terminal on your ticket.</li>}
        <li><a className={hrefClass} href={transfer||"/transfers"}>{transfer?trip.airport+" pickup options":"Choose pickup and drop-off"}</a></li>
        {stay&&<li><a className={hrefClass} href={stay} rel="sponsored noreferrer">Find stays in {trip.city}</a></li>}
        <li><a className={hrefClass} href={tourHref(trip.city,trip.currency)}>Things to do in {trip.city}</a></li>
      </ol>
      {late&&<p>Confirm after-hours pickup and late check-in. For arrivals after midnight, check which night to reserve.</p>}
      <p>Confirm dates, guests, pickup point and total cost at partner checkout.</p>
      {airport&&<p>Airport reference · {airport.description}</p>}
      <button className="gth-btn" onClick={()=>setSharing(!sharing)}>Share trip</button>
      <button className="gth-btn" onClick={()=>{save(null);setSharing(false);setLate(false);setError("")}}>Clear trip</button>
      {sharing&&<input aria-label="Trip link" className="gth-input w-full" readOnly onFocus={e=>e.target.select()} value={location.origin+"/#trip?"+signature}/>}
    </article>}
    <h3 className="mt-5 font-semibold">Flight routes and airport guides</h3>
    <ul className="grid gap-3 sm:grid-cols-3">{flights.map(([from,to])=><li className="gth-glass rounded-xl p-4" key={from}>
      <a className={hrefClass} href={flightHref(to,from,trip)!}>{from} → {to} flights</a><br/>
      <a className={hrefClass} href={"/travel/airports/"+to.toLowerCase()}>{to} terminal and transfers</a>
    </li>)}</ul>
  </section>;
}
