"use client";
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";
import {HOTEL_DESTINATIONS} from "@/lib/travel/hotel-routing";
import WorldwideStayWidget from "@/components/hotel/WorldwideStayWidget";
import type {ConnectedTrip} from "@/lib/travel/connected-trip";
type Props={trip:ConnectedTrip;countries:{code:string;name:string}[];childrenAges:string;onChildren:(value:string)=>void;onEdit:(change:Partial<ConnectedTrip>)=>void};
const field="flex min-w-0 flex-col gap-2 text-xs font-semibold text-[var(--text)]";
/** Stay preferences are validated on the server before a booking URL is constructed. */
export default function TravelStaySearch({trip,countries,childrenAges,onChildren,onEdit}:Props){
 return <WorldwideStayWidget initialCurrency={trip.currency} fallback={<form action="/travel/stay-search" method="get" aria-label="Search hotels" className="min-w-0 space-y-4" data-gth-travel-stay-search="true">
  <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
   <label className={field}>Destination country<select name="tripCountry" required value={trip.country} onChange={e=>onEdit({country:e.target.value})}><option value="">Choose country</option>{countries.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
   <label className={field}>Destination city<input name="tripCity" list="travel-stay-destinations" required minLength={2} maxLength={80} value={trip.city} placeholder="Mumbai, London, Tokyo…" onChange={e=>onEdit({city:e.target.value})} autoComplete="off"/><datalist id="travel-stay-destinations">{HOTEL_DESTINATIONS.filter(row=>row[1]===trip.country).map(row=><option key={row[2]} value={row[0]}/>)}</datalist></label>
   <label className={field}>Check-in<input name="tripStart" type="date" required value={trip.start} onChange={e=>onEdit({start:e.target.value})}/></label>
   <label className={field}>Check-out<input name="tripEnd" type="date" required min={trip.start||undefined} value={trip.end} onChange={e=>onEdit({end:e.target.value})}/></label>
  </div>
  <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
   <label className={field}>Adults per room<input type="number" name="tripAdults" required min={1} max={20} value={trip.adults} onChange={e=>onEdit({adults:Number(e.target.value)})}/></label>
   <label className={field}>Rooms<input type="number" name="tripRooms" required min={1} max={8} value={trip.rooms} onChange={e=>onEdit({rooms:Number(e.target.value)})}/></label>
   <label className={field}>Child ages per room<input name="tripChildren" value={childrenAges} onChange={e=>onChildren(e.target.value)} maxLength={31} placeholder="e.g. 4, 9"/></label>
   <label className={field}>Currency<select name="tripCurrency" value={trip.currency} onChange={e=>onEdit({currency:e.target.value})}>{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>
  </div>
  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
   <p className="max-w-xl text-xs leading-5 text-[var(--text-soft)]">Explore star ratings, photos, amenities, and room options. Mapped destinations open directly with your stay details. Other destinations require confirmation on the booking site.</p>
   <button type="submit" className="gth-btn-gold inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-6 text-sm font-semibold">Find rooms</button>
  </div>
 </form>}/>;
}
