"use client";
import {useSyncExternalStore} from "react";
import {useSearchParams} from "next/navigation";
import NearbyHotelDiscovery from "@/components/hotel/NearbyHotelDiscovery";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

// The existing discovery API derives approximate location at trusted ingress.
// No precise GPS, extra supplier SDK, server data dependency or shared geo HTML.
const ignoreCountry=()=>{};
const subscribe=()=>()=>{};
const clientSnapshot=()=>true,serverSnapshot=()=>false;
export default function AppNearbyHotels(){
 const params=useSearchParams();
 // A force-static shell has no URL query at build time. Match its initial
 // empty render before applying the actual selected-city URL after hydration.
 const mounted=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);
 // Match website behavior: automatic area previews must not distract from
 // an explicitly selected city, hotel or restored booking.
 if(!mounted||["city","destination","name","hotelId","placeId"].some(key=>Boolean(params.get(key))))return null;
 return <NearbyHotelDiscovery currency={hotelCurrency(params.get("currency"))} onCountry={ignoreCountry}/>;
}
