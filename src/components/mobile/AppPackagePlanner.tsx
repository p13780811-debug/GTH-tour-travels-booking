"use client";
import TravelPackagePlanner from "@/components/travel/TravelPackagePlanner";
import useAppDisplay from "./useAppDisplay";
export default function AppPackagePlanner(){const {currency,ready,update}=useAppDisplay();return ready?<TravelPackagePlanner initialCurrency={currency} onCurrencyChange={value=>update({currency:value})}/>:<p role="status">Loading your planner…</p>;}
