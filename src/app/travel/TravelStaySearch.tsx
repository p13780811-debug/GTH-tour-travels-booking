"use client";
import {HOTEL_CURRENCY_OPTIONS} from "@/lib/travel/hotel-currency";
import {HOTEL_DESTINATIONS,findHotelDestination} from "@/lib/travel/hotel-reviewed-destinations";
import {resolveHotelDates} from "@/lib/travel/hotel-routing";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
const reviewedHotelPlaces=HOTEL_DESTINATIONS.map(([name,countryCode])=>({name,countryCode}));
import WorldwideStayWidget from "@/components/hotel/WorldwideStayWidget";
import type {ConnectedTrip} from "@/lib/travel/connected-trip";
type Props={trip:ConnectedTrip;countries:{code:string;name:string}[];childrenAges:string;onChildren:(value:string)=>void;onEdit:(change:Partial<ConnectedTrip>)=>void};
const field="flex min-w-0 flex-col gap-2 text-xs font-semibold text-[var(--text)]";
/** Stay preferences are validated on the server before a booking URL is constructed. */
export default function TravelStaySearch({trip,countries,childrenAges,onChildren,onEdit}:Props){
 const dates=resolveHotelDates(trip.start,trip.end);
 return <WorldwideStayWidget initialCurrency={trip.currency} onCurrencyChange={currency=>onEdit({currency})} fallback={<form action="/travel/stay-search" method="get" aria-label="Search hotels" className="min-w-0 space-y-4" data-gth-travel-stay-search="true">
  <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
   <MarketplacePlaceField name="tripCity" label="Destination city" field="gth-input w-full min-w-0" initialText={trip.city} initialPlace={trip.city&&findHotelDestination(trip.city,trip.country)?{name:trip.city,countryCode:trip.country}:undefined} extraPlaces={reviewedHotelPlaces} reviewedOnly onPlaceChange={place=>onEdit({city:place?.name??"",country:place?.countryCode??""})}/>
   <label className={field}>Destination country<input name="tripCountry" value={trip.country} type="hidden"/><input readOnly value={countries.find(c=>c.code===trip.country)?.name??trip.country} placeholder="Selected automatically"/></label>
   <label className={field}>Check-in<input name="tripStart" type="date" required value={trip.start||dates.checkin} onChange={e=>onEdit({start:e.target.value})}/></label>
   <label className={field}>Check-out<input name="tripEnd" type="date" required min={trip.start||undefined} value={trip.end||dates.checkout} onChange={e=>onEdit({end:e.target.value})}/></label>
  </div>
  <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
   <label className={field}>Adults per room<input type="number" name="tripAdults" required min={1} max={20} value={trip.adults} onChange={e=>onEdit({adults:Number(e.target.value)})}/></label>
   <label className={field}>Rooms<input type="number" name="tripRooms" required min={1} max={8} value={trip.rooms} onChange={e=>onEdit({rooms:Number(e.target.value)})}/></label>
   <label className={field}>Child ages per room<input name="tripChildren" value={childrenAges} onChange={e=>onChildren(e.target.value)} maxLength={31} placeholder="e.g. 4, 9"/></label>
   <label className={field}>Currency<select className="gth-input w-auto! max-w-40" name="tripCurrency" value={trip.currency} onChange={e=>onEdit({currency:e.target.value})}>{HOTEL_CURRENCY_OPTIONS.map(item=><option key={item.code} value={item.code}>{item.code}</option>)}</select></label>
  </div>
  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
   <p className="max-w-xl text-xs leading-5 text-[var(--text-soft)]">Explore star ratings, photos, amenities, and room options. Saved destinations open directly with your stay details. Use worldwide search for any other destination.</p>
   <button type="submit" className="gth-btn-gold inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-6 text-sm font-semibold">Find rooms</button>
  </div>
 </form>}/>;
}
