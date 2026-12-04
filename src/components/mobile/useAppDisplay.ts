"use client";
import {useMemo,useSyncExternalStore} from "react";
import {APP_DISPLAY_EVENT,APP_DISPLAY_KEY,DEFAULT_APP_DISPLAY,parseAppDisplay,type AppDisplayPreferences} from "@/lib/mobile/display-preferences";
const serverSnapshot=JSON.stringify(DEFAULT_APP_DISPLAY);
let memorySnapshot=serverSnapshot;
function subscribe(notify:()=>void){window.addEventListener(APP_DISPLAY_EVENT,notify);window.addEventListener("storage",notify);return ()=>{window.removeEventListener(APP_DISPLAY_EVENT,notify);window.removeEventListener("storage",notify);};}
function snapshot(){try{return window.localStorage.getItem(APP_DISPLAY_KEY)||memorySnapshot;}catch{return memorySnapshot;}}
export default function useAppDisplay(){
 const raw=useSyncExternalStore(subscribe,snapshot,()=>serverSnapshot);
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 const preferences=useMemo(()=>parseAppDisplay(raw),[raw]);
 const update=(change:Partial<AppDisplayPreferences>)=>{
  const next=parseAppDisplay(JSON.stringify({...parseAppDisplay(snapshot()),...change}));
  memorySnapshot=JSON.stringify(next);try{window.localStorage.setItem(APP_DISPLAY_KEY,memorySnapshot);}catch{}
  window.dispatchEvent(new Event(APP_DISPLAY_EVENT));
 };
 return {...preferences,ready,update};
}
