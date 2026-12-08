"use client";

import {useEffect,useRef,useState} from "react";
import {loadNuiteeSdk,initializeNuiteeSdk} from "./nuitee-sdk";
import {hotelWhiteLabelSearchUrl,resolveHotelDates} from "@/lib/travel/hotel-routing";
import {connectNuiteeWidgetTheme} from "./nuitee-widget-theme";
import styles from "./NuiteeHotelsListWidget.module.css";
import {hotelCurrency} from "@/lib/travel/hotel-currency";

type LiteHotelsListOptions={
  selector:string;
  placeId:string;
  currency:string;
  hasSearchBar:boolean;
  rows:number;
  primaryColor?:string;
  deepLinkParams:string;
  labelsOverride:{searchAction:string;placePlaceholderText:string};
};
/** Official first-party Nuitee SDK: real supplier imagery and exact hotel
 * booking click-through to our configured White Label. No catalogue API key.
 * Never intercept supplier hotel clicks or substitute an OSM identity.
 * The existing GTH CSS and day/night tokens own the surrounding layout.
 */
export default function NuiteeHotelsListWidget({
  placeId,placeLabel,id,rows=1,currency="INR"
}:{
  placeId:string;placeLabel:string;id:string;rows?:number;currency?:string;
}){
  const initialized=useRef(false);
  const displayCurrency=hotelCurrency(currency);
  // Official supplier SDK owns exact hotel identity. Only pass default stay
  // context on its deep links, never guess a property or city identifier.
  const dates=resolveHotelDates(undefined,undefined);
  const occupancies=[{adults:2,children:[]}];
  const deepLinkParams=new URLSearchParams({language:"en",currency:displayCurrency,
    checkin:dates.checkin,checkout:dates.checkout,
    occupancies:btoa(JSON.stringify(occupancies))}).toString();
  const safeBookingPicker=hotelWhiteLabelSearchUrl(displayCurrency,{
    checkin:dates.checkin,checkout:dates.checkout,occupancies});
  const supplierRoot=useRef<HTMLDivElement>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const root=supplierRoot.current;
    return root?connectNuiteeWidgetTheme(root):undefined;
  },[]);
  useEffect(()=>{
    if(initialized.current)return;
    if(!/^ChIJ[A-Za-z0-9_-]{12,80}$/.test(placeId))return;
    let live=true;
    void loadNuiteeSdk("HotelsList").then(sdk=>{
      if(!live||initialized.current)return;
      initialized.current=true;
      try{
        initializeNuiteeSdk(sdk);
        const color=getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
        const options:LiteHotelsListOptions={
          selector:"#"+id,
          placeId,
          currency:displayCurrency,
          hasSearchBar:false,
          rows,
          deepLinkParams,
          labelsOverride:{searchAction:"View hotels",placePlaceholderText:"Choose a destination"}
        };
        if(/^#[\da-f]{6}$/i.test(color))options.primaryColor=color;
        const task=sdk.HotelsList.create(options);
        if(task&&typeof task==="object"&&"catch" in task&&typeof task.catch==="function"){
          (task as Promise<unknown>).catch(()=>{if(live)setFailed(true);});
        }
      }catch{initialized.current=false;if(live)setFailed(true);}
    }).catch(()=>{if(live)setFailed(true);});
    return ()=>{live=false;};
  },[id,placeId,rows,displayCurrency]);

  return <div className="min-w-0" aria-label={"GTH Worldwide Stays listings near "+placeLabel}>
    <div ref={supplierRoot} id={id} className={"min-w-0 "+styles.supplier} data-gth-nuitee-supplier-hotels="true"/>
    {failed?<p role="status" className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-sm text-[var(--text-soft)]">
      Supplier hotel cards are unavailable in this browser. You can still browse the booking site directly.
    </p>:null}
    <p className="mt-2 text-xs text-[var(--text-soft)]">
      Room photos and details are supplied by the connected accommodation provider. Check dates, total price and booking conditions before payment.
    </p>
    <a href={safeBookingPicker}
      target="_blank" rel="noopener noreferrer sponsored"
      className="gth-btn-gold mt-3 inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold">
      Browse on booking site
    </a>
  </div>;
}
