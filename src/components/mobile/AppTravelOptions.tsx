"use client";
import {useCallback,useState} from "react";
import TripAffiliateWidgets from "@/components/travel/TripAffiliateWidgets";

/** Preserve the existing supplier embed without loading it behind a closed rail. */
export default function AppTravelOptions(){
 const [opened,setOpened]=useState(false);
 const attach=useCallback((node:HTMLDetailsElement|null)=>{if(node)setOpened(node.open);},[]);
 return <details ref={attach} onToggle={event=>setOpened(event.currentTarget.open)} className="gth-app-section mx-auto w-full max-w-6xl px-4 py-3">
  <summary className="gth-glass min-h-11 cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold">More travel options</summary>
  {opened&&<TripAffiliateWidgets/>}
 </details>;
}
