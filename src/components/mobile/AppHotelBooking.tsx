"use client";
import {useEffect} from "react";
import HotelBookingExperience from "@/components/hotel/HotelBookingExperience";
import useAppDisplay from "./useAppDisplay";
export default function AppHotelBooking(){const {currency,ready}=useAppDisplay();useEffect(()=>{if(!ready)return;const url=new URL(window.location.href);if(url.searchParams.has("currency")&&url.searchParams.get("currency")!==currency){url.searchParams.set("currency",currency);window.history.replaceState(null,"",url);}},[currency,ready]);return ready?<HotelBookingExperience searchPath="/app/hotels" currency={currency}/>:<p role="status">Loading hotel search…</p>;}
