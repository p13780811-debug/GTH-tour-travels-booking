"use client";
import {useSearchParams} from "next/navigation";
import NearbyHotelDiscovery from "@/components/hotel/NearbyHotelDiscovery";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

// The existing discovery API derives approximate location at trusted ingress.
// No precise GPS, extra supplier SDK, server data dependency or shared geo HTML.
const ignoreCountry=()=>{};
export default function AppNearbyHotels(){
 const params=useSearchParams();
 // Match website behavior: automatic area previews must not distract from
 // an explicitly selected city, hotel or restored booking.
 if(["city","destination","name","hotelId","placeId"].some(key=>Boolean(params.get(key))))return null;
 return <NearbyHotelDiscovery currency={hotelCurrency(params.get("currency"))} onCountry={ignoreCountry}/>;
}
