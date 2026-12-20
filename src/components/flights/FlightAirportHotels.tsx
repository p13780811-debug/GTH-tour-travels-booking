"use client";
import {useEffect,useRef,useState} from "react";
import {Hotel,MapPin,ArrowUpRight,ChevronLeft,ChevronRight} from "lucide-react";
import {hotelBookingParams,hotelWhiteLabelUrl,parseHotelBookingSearch} from "@/lib/travel/hotel-whitelabel";
import catalogues from "@/data/airport-hotel-catalogues.json";
import {tripDestinationHotelHref,tripArrivalHotelHref} from "@/lib/travel/trip-direct-affiliate";
import {nextArrivalDay,selectArrivalHotels,selectArrivalPhotoRail,type ArrivalAirport,type ArrivalHotel} from "@/lib/flights/arrival-marketplace";
type Props={airport:ArrivalAirport;departure:string;returnDate:string;people:string;currency:string;surface:"web"|"app"};
export default function FlightAirportHotels({airport,departure,returnDate,people,currency,surface}:Props){
 const section=useRef<HTMLElement>(null);
 const stayDetails=useRef<HTMLDetailsElement>(null);
 const [failedPhotos,setFailedPhotos]=useState<string[]>([]);
 const [visible,setVisible]=useState(false),[loading,setLoading]=useState(false);
 const [data,setData]=useState<ReturnType<typeof selectArrivalHotels>>(null),[placeId,setPlaceId]=useState<string|null>(null);
 const [checkin,setCheckin]=useState(departure),[checkout,setCheckout]=useState(returnDate>departure?returnDate:nextArrivalDay(departure));
 const [confirmed,setConfirmed]=useState(false);
 const [catalogue,setCatalogue]=useState<ReturnType<typeof selectArrivalHotels>>(null);
 const [checkingCatalogue,setCheckingCatalogue]=useState(catalogues.includes(airport.code));
 useEffect(()=>{
  if(!catalogues.includes(airport.code))return;
  const controller=new AbortController();
  const timer=window.setTimeout(()=>controller.abort(),8000);
  let active=true;
  void fetch("/data/airport-hotels/"+airport.code+".json",{signal:controller.signal})
   .then(async response=>{
    if(!response.ok)return;
    const raw=await response.json();
    if(active && raw.iata===airport.code)setCatalogue(selectArrivalHotels(raw,airport));
   }).catch(()=>{}).finally(()=>{window.clearTimeout(timer);if(active)setCheckingCatalogue(false);});
  return ()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[airport]);
 const [rooms,setRooms]=useState("1");
 const [adults,setAdults]=useState(/^[1-8]$/.test(people)?people:"1");
 useEffect(()=>{
  if(visible)return;
  const element=section.current;if(!element)return;
  if(!("IntersectionObserver" in window))return;
  let inView=false,scrolled=false;
  const reveal=()=>{if(inView&&scrolled){setVisible(true);observer.disconnect();window.removeEventListener("scroll",onScroll);}};
  const onScroll=(event:Event)=>{if(event.isTrusted){scrolled=true;reveal();}};
  const observer=new IntersectionObserver(entries=>{inView=entries.some(entry=>entry.isIntersecting);reveal();},{rootMargin:"0px",threshold:0.01});
  window.addEventListener("scroll",onScroll,{passive:true});observer.observe(element);return()=>{observer.disconnect();window.removeEventListener("scroll",onScroll);};
 },[visible]);
 useEffect(()=>{
  if(!visible)return;
  const controller=new AbortController();
  let active=true;
  const timer=window.setTimeout(()=>controller.abort(),12000);
  setLoading(true);setData(null);setPlaceId(null);
  const params=new URLSearchParams({iata:airport.code});
  void fetch("/api/flights/arrival-hotels?"+params,{signal:controller.signal}).then(async res=>{
   if(!res.ok)return;
   const payload=await res.json();const parsed=selectArrivalHotels(payload,airport);
   if(active&&!controller.signal.aborted&&parsed){setData(parsed);if(typeof payload.placeId==="string"&&/^[A-Za-z0-9_-]{5,255}$/.test(payload.placeId))setPlaceId(payload.placeId);}
  }).catch(()=>{/* booking handoffs remain available */}).finally(()=>{window.clearTimeout(timer);if(active)setLoading(false);});
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[airport,visible]);
 const canBook=confirmed&&/^[1-8]$/.test(adults)&&/^[1-8]$/.test(rooms)&&Number(rooms)<=Number(adults);
 const occupancies=Array.from({length:Math.min(8,Math.max(1,Number(rooms)||1))},(_,i)=>({adults:Math.floor(Number(adults)/Number(rooms))+(i<Number(adults)%Number(rooms)?1:0),children:[] as number[]}));
 const propertyLink=(hotel:ArrivalHotel)=>{
  if(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(hotel.id)){
   const stay=canBook&&suggestedStay?new URLSearchParams({checkin,checkout,adults,rooms,currency}).toString():"";
   return "/hotels/stay/"+encodeURIComponent(hotel.id)+(stay?"?"+stay:"");
  }
  if(!canBook)return null;
  const parsed=parseHotelBookingSearch(hotelBookingParams({hotelId:hotel.id,checkin,checkout,occupancies,currency}));
  if(!parsed)return null;
  return /^lp[0-9a-f]{5,32}$/i.test(hotel.id)?hotelWhiteLabelUrl(parsed):null;
 };
 const validStay=canBook&&Boolean(parseHotelBookingSearch(hotelBookingParams({hotelId:"validation",checkin,checkout,occupancies,currency}))); 
 const suggestedStay=parseHotelBookingSearch(hotelBookingParams({hotelId:"validation",checkin,checkout,occupancies,currency}));
 const directStay=placeId&&suggestedStay?hotelWhiteLabelUrl({...suggestedStay,hotelId:undefined,placeId}):null;
 const tripSlug=airport.city.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const tripPath=tripArrivalHotelHref(airport.city,airport.countryCode,checkin,checkout,adults,rooms,currency)??tripDestinationHotelHref(tripSlug,airport.countryCode);
 const cityPath=directStay??(surface==="app"?"/app/hotels":"/hotels")+"?"+new URLSearchParams({view:"booking",...(airport.city?{city:airport.city}:{}),country:airport.countryCode,...(suggestedStay?{checkin,checkout,adults,rooms,currency}:{})});
 const rail=selectArrivalPhotoRail(data,failedPhotos,catalogue);
 const list=useRef<HTMLUListElement>(null);
 const [edges,setEdges]=useState({start:true,end:true});
 useEffect(()=>{
  const node=list.current;
  if(!node)return;
  const update=()=>{
   const start=node.scrollLeft<=1,end=node.scrollLeft+node.clientWidth>=node.scrollWidth-1;
   setEdges(old=>old.start===start&&old.end===end?old:{start,end});
  };
  const resize=new ResizeObserver(update);
  resize.observe(node);
  node.addEventListener("scroll",update,{passive:true});
  update();
  return ()=>{resize.disconnect();node.removeEventListener("scroll",update);};
 },[rail.items.length]);
 function move(direction:number){
  const node=list.current;
  if(!node||node.children.length<2)return;
  const step=node.children[1].getBoundingClientRect().left-node.children[0].getBoundingClientRect().left;
  const count=Math.max(1,Math.round(node.clientWidth/step));
  node.scrollBy({left:direction*count*step,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 const arrow="absolute top-1/3 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-lg hover:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-[var(--gold)] disabled:invisible";
 const openStayDates=()=>{
  if(stayDetails.current){stayDetails.current.open=true;stayDetails.current.scrollIntoView({block:"nearest"});stayDetails.current.querySelector("input")?.focus({preventScroll:true});}
 };
 const cards=(items:ArrivalHotel[])=> <ul ref={list} id="flight-stays-list" aria-label="Hotel photo cards" data-flight-hotel-rail="true" className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-2 sm:gap-4">{items.map(hotel=>{
  const link=propertyLink(hotel);
  return <li key={hotel.id} className="flex w-[min(76vw,252px)] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)]">
   {hotel.image&&<div className="aspect-[16/10] overflow-hidden bg-[var(--bg-soft)]"><img src={hotel.image} alt={hotel.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={()=>setFailedPhotos(old=>old.includes(hotel.image!)?old:[...old,hotel.image!])}/></div>}
   <div className="flex flex-1 flex-col gap-2 p-3">
    <p className="flex flex-wrap items-center gap-1 text-xs text-[var(--text-soft)]"><MapPin size={13} aria-hidden="true"/>{hotel.city}{hotel.distanceKm!==null&&<span className="rounded-full border border-[var(--border)] px-2 py-0.5">{hotel.distanceKm.toFixed(1)} km straight line to {airport.code}</span>}</p>
    <h4 className="line-clamp-2 text-sm font-semibold">{hotel.name}</h4>
    {link?<a href={link} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm">{link.startsWith("/hotels/stay/")?"View property details":"Check rooms"}<ArrowUpRight size={15} aria-hidden="true"/></a>:<button type="button" onClick={openStayDates} className="gth-btn-gold mt-auto inline-flex min-h-11 items-center justify-center px-3 text-sm">Choose stay dates</button>}
   </div>
  </li>;
 })}</ul>;
 return <section ref={section} id="flight-airport-hotels" aria-labelledby="flight-airport-hotel-title" className="min-w-0 scroll-mt-32 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h3 id="flight-airport-hotel-title" className="flex items-center gap-2 text-lg font-bold"><Hotel size={20} aria-hidden="true" className="text-[var(--gold)]"/>{rail.kind==="nearby"?rail.items.length+" "+(rail.items.length===1?"stay":"stays")+" near "+airport.name+" ("+airport.code+")":"Stays in "+(airport.city||airport.countryCode)}</h3>
   <div className="flex flex-wrap gap-2"><a href={cityPath} className="gth-btn-gold inline-flex min-h-11 items-center gap-1 px-3 text-sm">View all stays<ArrowUpRight size={14} aria-hidden="true"/></a>{tripPath&&<a href={tripPath} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex min-h-11 items-center px-3 text-sm">Compare stays</a>}</div>
  </div>
  {!visible&&!rail.items.length&&!checkingCatalogue&&<button type="button" onClick={()=>setVisible(true)} className="gth-btn mt-3 inline-flex min-h-11 items-center px-3 text-sm">Show hotel options</button>}
  {(loading||checkingCatalogue)&&!rail.items.length&&<p role="status" className="mt-3 text-sm text-[var(--text-soft)]">Finding destination stays…</p>}
  {rail.items.length>0&&<div className="relative mt-3">
   {cards(rail.items)}
   <button type="button" aria-label="Previous stays" aria-controls="flight-stays-list" className={arrow+" -left-3"} disabled={edges.start} onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button>
   <button type="button" aria-label="Next stays" aria-controls="flight-stays-list" className={arrow+" -right-3"} disabled={edges.end} onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button>
  </div>}
  {visible&&!loading&&!checkingCatalogue&&!rail.items.length&&<p role="status" className="mt-3 text-sm text-[var(--text-soft)]">Explore all stays in {airport.city||airport.code}.</p>}
  <details ref={stayDetails} id="arrival-stay-dates" className="mt-3 scroll-mt-36 rounded-xl border border-[var(--border)] p-3">
   <summary className="cursor-pointer text-sm font-semibold">{validStay?"Stay dates confirmed · Edit":"Confirm stay dates and guests"}</summary>
   <div className="mt-3 grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
    <label className="min-w-0 text-xs font-semibold">Check-in<input type="date" value={checkin} onChange={e=>{setCheckin(e.target.value);setConfirmed(false);}} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-sm"/></label>
    <label className="min-w-0 text-xs font-semibold">Check-out<input type="date" min={nextArrivalDay(checkin)||undefined} value={checkout} onChange={e=>{setCheckout(e.target.value);setConfirmed(false);}} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-sm"/></label>
    <label className="min-w-0 text-xs font-semibold">Adults<select value={adults} onChange={e=>{setAdults(e.target.value);setConfirmed(false);}} className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2">{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
    <label className="min-w-0 text-xs font-semibold">Rooms<select value={rooms} onChange={e=>{setRooms(e.target.value);setConfirmed(false);}} className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2">{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
   </div>
   <label className="mt-3 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I confirm these are my actual stay dates and adult guests.</label>
   {confirmed&&(!canBook||!parseHotelBookingSearch(hotelBookingParams({hotelId:"validation",checkin,checkout,occupancies,currency})))&&<p role="alert" className="text-sm">Choose valid future stay dates and at least one adult per room.</p>}
  </details>
 </section>;
}
