"use client";
import dynamic from "next/dynamic";
import {usePathname} from "next/navigation";
import {useState} from "react";
import NearbyHotelDiscovery from "./NearbyHotelDiscovery";

// Split the feature chunk: other hotel routes do not download its client code.
const NuiteeHotelOffers=dynamic(()=>import("@/components/hotel/NuiteeHotelOffers"),{ssr:false});
/** Exact-path mount: never adds cards to /hotels/results, /hotels/stay or supplier redirects. */
export default function HotelsDiscoveryPlacement({currency="INR",showNearby=true,showOffers=true,initialArea}:{currency?:string;showNearby?:boolean;showOffers?:boolean;initialArea?:{country:string;city:string}}){
 const pathname=usePathname();
 const [country,setCountry]=useState("");
 return (pathname==="/hotels"||pathname==="/app/hotels"||pathname==="/app/hotels/directory")?<>{showNearby&&<NearbyHotelDiscovery currency={currency} key={initialArea?initialArea.country+":"+initialArea.city:"local"} onCountry={setCountry} initialArea={initialArea} cityOnly={Boolean(initialArea)} cacheOnly={Boolean(initialArea)} showAreaForm={!initialArea}/>}{showOffers&&<NuiteeHotelOffers currency={currency} preferredCountry={country}/>}</>:null;
}
