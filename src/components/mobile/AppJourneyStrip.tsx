import Link from "next/link";
import {Compass,Hotel,Plane,Route} from "lucide-react";
import {destinationFlightHref} from "@/lib/destinations/ecosystem";
import {mobileAppHref} from "@/lib/mobile/routes";

/** Navigation from an existing catalogue context, never a room/seat availability claim. */
export default function AppJourneyStrip({city,countryCode,flightCity}:{city:string;countryCode?:string|null;flightCity?:string}){
 const stays="/app/hotels?"+new URLSearchParams({city,...(countryCode?{country:countryCode}:{})});
 const services=[
  {name:"Stay",detail:"Search city stays",href:stays,Icon:Hotel},
  {name:"Fly",detail:"Choose route & dates",href:mobileAppHref(destinationFlightHref(flightCity||city,countryCode)),Icon:Plane},
  {name:"Move",detail:"Choose your pickup",href:"/app/services/transfers",Icon:Route},
  {name:"Explore",detail:"Tours & experiences",href:"/app/services/tours?"+new URLSearchParams({q:city}),Icon:Compass},
 ];
 return <section aria-label={"Complete your trip to "+city} className="my-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
  <h2 className="text-base! font-semibold!">Complete your trip</h2><p className="mt-2 text-xs text-[var(--text-soft)]">Plan {city} with connected services.</p>
  <nav aria-label="Connected trip services" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{services.map(({name,detail,href,Icon})=><Link key={name} href={href} prefetch={false} className="gth-glass flex min-h-20 min-w-0 flex-col items-start justify-center gap-2 rounded-xl p-4"><span className="inline-flex items-center gap-2 text-sm font-semibold"><Icon size={17} aria-hidden="true"/>{name}</span><span className="text-[10px] text-[var(--text-soft)]">{detail}</span></Link>)}</nav>
 </section>;
}
