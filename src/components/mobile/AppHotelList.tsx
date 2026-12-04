"use client";
import NuiteeHotelsListWidget from "@/components/hotel/NuiteeHotelsListWidget";
import useAppDisplay from "./useAppDisplay";
export default function AppHotelList(props:{id:string;placeId:string;placeLabel:string;rows?:number;currency?:string}){const {currency,ready}=useAppDisplay();return ready?<NuiteeHotelsListWidget {...props} key={currency} currency={currency}/>:<p role="status">Loading stays…</p>;}
