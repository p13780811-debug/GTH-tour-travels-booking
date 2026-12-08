"use client";
import {useMemo,useSyncExternalStore} from "react";
import {usePathname} from "next/navigation";
import {hotelCurrency} from "@/lib/travel/hotel-currency";
import {HOTEL_SEARCH_QUERY_EVENT,isHotelSearchPath,replaceHotelSearchCurrency} from "@/components/hotel/useHotelSearchParams";
import {APP_DISPLAY_EVENT,APP_DISPLAY_KEY,DEFAULT_APP_DISPLAY,parseAppDisplay,type AppDisplayPreferences} from "@/lib/mobile/display-preferences";
const serverSnapshot=JSON.stringify(DEFAULT_APP_DISPLAY);
let memorySnapshot=serverSnapshot;
function subscribe(notify:()=>void){
 const events=[APP_DISPLAY_EVENT,"storage","popstate",HOTEL_SEARCH_QUERY_EVENT];
 for(const event of events)window.addEventListener(event,notify);
 return ()=>{for(const event of events)window.removeEventListener(event,notify);};
}
function snapshot(){
 let stored=memorySnapshot;try{stored=window.localStorage.getItem(APP_DISPLAY_KEY)||memorySnapshot;}catch{/* Device storage is optional. */}
 const url=new URL(window.location.href);
 if(!isHotelSearchPath(url.pathname))return stored;
 // Hotel pages use the same URL currency as the shared booking workspace.
 return JSON.stringify({...parseAppDisplay(stored),currency:hotelCurrency(url.searchParams.get("currency"))});
}
export default function useAppDisplay(){
 const pathname=usePathname();
 const raw=useSyncExternalStore(subscribe,snapshot,()=>serverSnapshot);
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const preferences=useMemo(()=>parseAppDisplay(raw),[raw]);
 const update=(change:Partial<AppDisplayPreferences>)=>{
  const next=parseAppDisplay(JSON.stringify({...parseAppDisplay(snapshot()),...change}));
  memorySnapshot=JSON.stringify(next);try{window.localStorage.setItem(APP_DISPLAY_KEY,memorySnapshot);}catch{}
  if(change.currency!==undefined&&isHotelSearchPath(pathname))replaceHotelSearchCurrency(next.currency);
  window.dispatchEvent(new Event(APP_DISPLAY_EVENT));
 };
 return {...preferences,ready,update};
}
