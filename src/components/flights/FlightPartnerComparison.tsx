import FlightSearchFormGate from "./FlightSearchFormGate";
import {redirect} from "next/navigation";
import {tripFlightSearchHref,tripDirectHref} from "@/lib/travel/trip-direct-affiliate";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import {comparisonPath,readFlightComparison,type FlightWorkspaceQuery,type ComparisonSurface} from "@/lib/flights/partner-comparison";

const input="mt-1 block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
const airport=(code:string)=>{const record=resolveWorldwideAirport(code);return record?{code:record.code,name:(record.city||record.name).slice(0,75),countryCode:record.countryCode,detail:record.name.slice(0,120)}:undefined;};

export default function FlightPartnerComparison({query,surface}:{query:FlightWorkspaceQuery;surface:ComparisonSurface}){
 const {context,submitted,valid,today,latest}=readFlightComparison(query);
 const trip=query.engine==="trip";
 const href=trip&&valid?(!context.returnDate?tripFlightSearchHref(context.origin,context.destination,context.departDate,context.people):tripFlightSearchHref(context.origin,context.destination,context.departDate,context.people,new Date(),context.returnDate)):null;
 if(href)redirect(href);
 return <section id="flight-comparison" aria-labelledby="flight-comparison-title" className="my-4 scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6">
  <h2 id="flight-comparison-title" className="text-lg font-semibold">{trip?"Compare fares":"Choose your flight dates"}</h2>
  <form method="GET" action={comparisonPath(surface)+"#flight-comparison"} className="mt-4">
   <FlightSearchFormGate>
   <input type="hidden" name="compare" value="1"/>
   {trip&&<input type="hidden" name="engine" value="trip"/>}
   {context.currency&&<input type="hidden" name="currency" value={context.currency}/>}
   <MarketplacePlaceField name="origin" label="From" airport worldwideAirport field={input} initialPlace={airport(context.origin)}/>
   <MarketplacePlaceField name="destination" label="To" airport worldwideAirport field={input} initialPlace={airport(context.destination)}/>
   <label className="text-xs font-semibold">Departure<input type="date" name="departDate" min={today} max={latest} required defaultValue={context.departDate} className={input}/></label>
   <label className="text-xs font-semibold">Return (optional)<input type="date" name="returnDate" min={today} max={latest} defaultValue={context.returnDate} className={input}/></label>
   <label className="text-xs font-semibold">Adults · Economy<select name="people" defaultValue={context.people} className={input}>{Array.from({length:8},(_,i)=>i+1).map(n=><option value={n} key={n}>{n}</option>)}</select></label>
   <button className="gth-btn-gold self-end" type="submit">{trip?"Compare fares":"Search flights"}</button>
   </FlightSearchFormGate>
  </form>
  {submitted&&!valid&&<p role="alert" className="mt-3 text-sm">Select different airports, valid future dates and a later return date if needed.</p>}
  {trip&&<div className="mt-4">
   {context.returnDate?<p className="text-sm">For round-trip comparisons, confirm both dates on the external booking site. <a href={tripDirectHref("flights")??"/flights"} target="_blank" rel="noopener noreferrer sponsored" className="underline">Compare round-trip fares ↗</a></p>:<p className="text-sm text-[var(--text-soft)]">Compare matching economy flights on an external booking site. Confirm the final fare and currency there.</p>}
  </div>}
 </section>;
}
