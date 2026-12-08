"use client";
import {useEffect,useId,useState} from "react";
import {localMarketplacePlaces,mergeMarketplacePlaces,type MarketplacePlace} from "@/lib/travel/marketplace-places";

/** City/country hints use the existing free marketplace index. Free text stays
 * available for smaller towns; the server gateway still validates the route. */
export default function GroundCityInput({name,value,onValue,placeholder,className}:{name:string;value:string;onValue:(value:string)=>void;placeholder:string;className:string}){
 const id=useId(),[remote,setRemote]=useState<MarketplacePlace[]>([]);
 const query=value.trim().split(",")[0];
 useEffect(()=>{
  setRemote([]);if(query.length<2||query.length>70||value.includes(","))return;
  const controller=new AbortController();
  const timer=setTimeout(async()=>{const timeout=setTimeout(()=>controller.abort(),2500);try{
   const r=await fetch("/api/marketplace/places?"+new URLSearchParams({q:query}),{signal:controller.signal});
   if(r.ok){const rows:unknown=await r.json();if(!controller.signal.aborted)setRemote(mergeMarketplacePlaces([],rows));}
  }catch{}finally{clearTimeout(timeout);}},300);
  return()=>{clearTimeout(timer);controller.abort();};
 },[query,value]);
 const items=mergeMarketplacePlaces(localMarketplacePlaces(query,false),remote);
 return <><input name={name} value={value} onChange={e=>onValue(e.target.value)} list={id} placeholder={placeholder} minLength={2} maxLength={80} required autoComplete="off" className={className}/>
 <datalist id={id}>{items.map(p=><option key={p.countryCode+":"+p.name} value={p.name+", "+p.countryCode}/>)}</datalist></>;
}
