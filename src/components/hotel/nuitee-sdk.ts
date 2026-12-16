"use client";
import {HOTEL_BOOKING_ORIGIN,HOTEL_WIDGET_SCRIPT} from "@/lib/travel/hotel-whitelabel";

type SearchOptions={selector:string;primaryColor?:string;onSearchClick?:(searchData:unknown)=>void;deepLinkParams:string;labelsOverride:{searchAction:string;placePlaceholderText:string}};
type ListOptions=SearchOptions&{placeId:string;currency:string;hasSearchBar:boolean;rows:number};
type Sdk={init:(options:{domain:string;deepLinkParams:string})=>void;SearchBar:{create:(options:SearchOptions)=>unknown};HotelsList:{create:(options:ListOptions)=>unknown}};
type Widget= "SearchBar" | "HotelsList";
type SdkWindow=Window&{LiteAPI?:Sdk;__gthNuiteeInitialized?:WeakSet<Sdk>};
const SCRIPT_ID="gth-nuitee-hotels-list-sdk";
let pending:Promise<Sdk>|null=null;
const current=()=> (window as SdkWindow).LiteAPI;
export function loadNuiteeSdk(widget:Widget,retry=false):Promise<Sdk>{
 const loaded=current();
 if(loaded?.[widget]?.create)return Promise.resolve(loaded);
 if(pending)return pending.then(sdk=>{if(!sdk[widget]?.create)throw Error("Hotel widget unavailable");return sdk;});
 const task=new Promise<Sdk>((resolve,reject)=>{
  let script=document.getElementById(SCRIPT_ID) as HTMLScriptElement|null;
  if(script&&script.src!==HOTEL_WIDGET_SCRIPT){reject(Error("Unexpected supplier script"));return;}
  if(retry&&script){script.remove();script=null;}
  const created=!script;
  if(!script){script=document.createElement("script");script.id=SCRIPT_ID;script.src=HOTEL_WIDGET_SCRIPT;script.async=true;}
  const element=script;
  let timer=0;
  const cleanup=()=>{window.clearTimeout(timer);element.removeEventListener("load",finish);element.removeEventListener("error",fail);};
  const fail=()=>{cleanup();if(element.src===HOTEL_WIDGET_SCRIPT&&!current()?.[widget]?.create)element.remove();reject(Error("Hotel widget unavailable"));};
  const finish=()=>{const sdk=current();if(!sdk?.[widget]?.create){fail();return;}cleanup();resolve(sdk);};
  element.addEventListener("load",finish,{once:true});element.addEventListener("error",fail,{once:true});
  timer=window.setTimeout(fail,20000);
  if(created)document.head.appendChild(element);
 });
 pending=task;
 void task.then(()=>{if(pending===task)pending=null;},()=>{if(pending===task)pending=null;});
 return task;
}
/** Global configuration is stable; stay and currency belong to each widget. */
export function initializeNuiteeSdk(sdk:Sdk):void{
 const host=window as SdkWindow;
 const initialized=host.__gthNuiteeInitialized??=new WeakSet<Sdk>();
 if(initialized.has(sdk))return;
 sdk.init({domain:new URL(HOTEL_BOOKING_ORIGIN).hostname,deepLinkParams:"language=en"});
 initialized.add(sdk);
}
