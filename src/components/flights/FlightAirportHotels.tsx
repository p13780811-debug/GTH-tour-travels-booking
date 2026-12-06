"use client";
import {useEffect,useRef,useState} from "react";
import {Hotel,MapPin,ArrowUpRight} from "lucide-react";
import HotelPropertyImage from "@/components/hotel/HotelPropertyImage";
import {hotelBookingParams,hotelWhiteLabelUrl,parseHotelBookingSearch} from "@/lib/travel/hotel-whitelabel";
import {nextArrivalDay,selectArrivalHotels,airportPoint,type ArrivalAirport,type ArrivalHotel} from "@/lib/flights/arrival-marketplace";
type Props={airport:ArrivalAirport;departure:string;returnDate:string;people:string;currency:string;surface:"web"|"app"};
export default function FlightAirportHotels({airport,departure,returnDate,people,currency,surface}:Props){
 const section=useRef<HTMLElement>(null);
 const [visible,setVisible]=useState(false),[retry,setRetry]=useState(0),[loading,setLoading]=useState(false);
 const [data,setData]=useState<ReturnType<typeof selectArrivalHotels>>(null),[error,setError]=useState(false);
 const [checkin,setCheckin]=useState(departure),[checkout,setCheckout]=useState(returnDate>departure?returnDate:nextArrivalDay(departure));
 const [confirmed,setConfirmed]=useState(false);
 const [rooms,setRooms]=useState("1");
 const [adults,setAdults]=useState(/^[1-8]$/.test(people)?people:"1");
 useEffect(()=>{
  const element=section.current;if(!element)return;
  if(!("IntersectionObserver" in window)){setVisible(true);return;}
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"200px"});
  observer.observe(element);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!visible)return;
  const controller=new AbortController();
  let active=true;
  const timer=window.setTimeout(()=>controller.abort(),12000);
  setLoading(true);setError(false);setData(null);
  const params=new URLSearchParams({country:airport.countryCode,city:airport.city});
  void fetch("/api/hotels/discovery?"+params,{signal:controller.signal}).then(async res=>{
   if(!res.ok)throw Error("Hotel previews unavailable");
   const parsed=selectArrivalHotels(await res.json(),airport);
   if(!parsed)throw Error("Hotel identity mismatch");
   if(active&&!controller.signal.aborted)setData(parsed);
  }).catch(()=>{if(active)setError(true);}).finally(()=>{window.clearTimeout(timer);if(active)setLoading(false);});
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[airport,visible,retry]);
 const point=airportPoint(airport);
 const canBook=confirmed&&/^[1-8]$/.test(adults)&&/^[1-8]$/.test(rooms)&&Number(rooms)<=Number(adults);
 const occupancies=Array.from({length:Math.min(8,Math.max(1,Number(rooms)||1))},(_,i)=>({adults:Math.floor(Number(adults)/Number(rooms))+(i<Number(adults)%Number(rooms)?1:0),children:[] as number[]}));
 const propertyLink=(hotel:ArrivalHotel)=>{
  if(!canBook)return null;
  const parsed=parseHotelBookingSearch(hotelBookingParams({hotelId:hotel.id,checkin,checkout,occupancies,currency}));
  return parsed?hotelWhiteLabelUrl(parsed):null;
 };
 const validStay=canBook&&Boolean(parseHotelBookingSearch(hotelBookingParams({hotelId:"validation",checkin,checkout,occupancies,currency}))); 
 const cityPath=(surface==="app"?"/app/hotels":"/hotels")+"?"+new URLSearchParams({view:"booking",city:airport.city,country:airport.countryCode,...(validStay?{checkin,checkout,adults,rooms,currency}:{})});
 const cards=(items:ArrivalHotel[])=> <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map(hotel=>{
  const link=propertyLink(hotel);
  return <article key={hotel.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
   {hotel.image&&<HotelPropertyImage src={hotel.image} name={hotel.name} className="h-36 w-full object-cover" placeholderClassName="h-36 flex items-center justify-center"/>}
   <div className="flex flex-1 flex-col gap-2 p-3"><p className="flex items-center gap-1 text-xs text-[var(--text-soft)]"><MapPin size={14} aria-hidden="true"/>{hotel.city}{hotel.distanceKm!==null?" · "+hotel.distanceKm.toFixed(1)+" km from "+airport.code:""}</p><h4 className="break-words font-semibold">{hotel.name}</h4>{hotel.address&&<p className="text-xs leading-5 text-[var(--text-soft)]">{hotel.address}</p>}
   {link?<a href={link} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm">Check rooms<ArrowUpRight size={15} aria-hidden="true"/></a>:<a href="#arrival-stay-dates" className="gth-btn mt-auto inline-flex min-h-11 items-center justify-center px-3 text-sm">Confirm stay dates</a>}
   </div>
  </article>;
 })}</div>;
 return <section ref={section} id="flight-airport-hotels" aria-labelledby="flight-airport-hotel-title" className="min-w-0 scroll-mt-32 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
  <h3 id="flight-airport-hotel-title" className="flex items-center gap-2 text-lg font-bold"><Hotel size={20} aria-hidden="true" className="text-[var(--gold)]"/>Airport hotels · {airport.code}</h3>
  <p className="mt-2 text-sm text-[var(--text-soft)]">{point?"Explore available directory profiles within 10 km of the airport reference point.":"Airport distance data is not available for this code. Explore stays in the exact arrival city instead."} Rates and room availability are checked only at the booking provider.</p>
  <div id="arrival-stay-dates" className="mt-4 scroll-mt-32 rounded-xl border border-[var(--border)] p-3">
   <p className="text-sm font-semibold">Confirm actual hotel dates and guests</p>
   <p className="mt-1 text-xs text-[var(--text-soft)]">Flight departure is not necessarily arrival. Adjust the suggested dates and room allocation before checking rooms.</p>
   <div className="mt-3 grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
    <label className="min-w-0 text-xs font-semibold">Check-in<input type="date" value={checkin} onChange={e=>{setCheckin(e.target.value);setConfirmed(false);}} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-sm"/></label>
    <label className="min-w-0 text-xs font-semibold">Check-out<input type="date" min={nextArrivalDay(checkin)||undefined} value={checkout} onChange={e=>{setCheckout(e.target.value);setConfirmed(false);}} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-sm"/></label>
    <label className="min-w-0 text-xs font-semibold">Adults<select value={adults} onChange={e=>{setAdults(e.target.value);setConfirmed(false);}} className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2">{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
    <label className="min-w-0 text-xs font-semibold">Rooms<select value={rooms} onChange={e=>{setRooms(e.target.value);setConfirmed(false);}} className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2">{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
   </div>
   <label className="mt-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirm these are my actual stay dates and adult guests.</label>
   {confirmed&&(!canBook||!parseHotelBookingSearch(hotelBookingParams({hotelId:"validation",checkin,checkout,occupancies,currency})))&&<p role="alert" className="text-sm">Choose valid future stay dates and at least one adult per room.</p>}
  </div>
  {loading&&<p role="status" className="mt-4 text-sm">Checking destination hotel profiles…</p>}
  {data&&<div className="mt-4 space-y-4">
   {data.nearby.length>0&&<div><h4 className="mb-2 font-semibold">Closest available directory profiles</h4>{cards(data.nearby)}<p className="mt-2 text-xs text-[var(--text-soft)]">Straight-line distance, not driving or walking distance. Limited to the existing returned profiles.</p></div>}
   {data.city.length>0&&<div><h4 className="mb-2 font-semibold">Other stays in {airport.city}</h4>{cards(data.city)}</div>}
   {!data.nearby.length&&point&&<p className="text-sm text-[var(--text-soft)]">No verified nearby profiles were returned by this limited search. This does not mean hotels are sold out.</p>}
   {!data.nearby.length&&!data.city.length&&!point&&<p className="text-sm text-[var(--text-soft)]">No matching city profiles were returned.</p>}
   {data.partial&&<p className="text-xs text-[var(--text-soft)]">Some profiles may be cached or incomplete.</p>}
  </div>}
  {error&&<div className="mt-3 text-sm" role="status">Hotel profiles could not be checked. You can still search the destination. <button type="button" onClick={()=>setRetry(n=>n+1)} className="gth-btn min-h-11 px-3">Retry</button></div>}
  <a href={cityPath} className="gth-btn-gold mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm sm:w-auto">Search stays in {airport.city}<ArrowUpRight size={15} aria-hidden="true"/></a>
 </section>;
}
