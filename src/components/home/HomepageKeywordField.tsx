"use client";

import {useEffect,useId,useState} from "react";
import {localMarketplacePlaces,mergeMarketplacePlaces,type MarketplacePlace} from "@/lib/travel/marketplace-places";

/** Optional city suggestions for the existing free-text property, tender and
 * event queries. Keywords remain valid without selecting a city. */
export default function HomepageKeywordField({label,field}:{label:string;field:string}){
  const id=useId();
  const [text,setText]=useState("");
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(-1);
  const [remote,setRemote]=useState<MarketplacePlace[]>([]);
  const term=text.normalize("NFKC").trim();
  const items=open?mergeMarketplacePlaces(localMarketplacePlaces(term,false),remote):[];
  useEffect(()=>{
    if(!open||term.length<2||term.length>70||term.includes("..")||! /^[\p{L}\p{M}\p{N} .,'’()-]+$/u.test(term))return;
    const controller=new AbortController();
    let deadline:ReturnType<typeof setTimeout>|undefined;
    const timer=setTimeout(async()=>{
      deadline=setTimeout(()=>controller.abort(),2500);
      try{
        const response=await fetch("/api/marketplace/places?"+new URLSearchParams({q:term}),{signal:controller.signal});
        if(response.ok){
          const value:unknown=await response.json();
          if(!controller.signal.aborted)setRemote(mergeMarketplacePlaces([],value));
        }
      }catch{/* Local suggestions and free-text submission remain available. */}
      finally{if(deadline!==undefined)clearTimeout(deadline);}
    },300);
    return ()=>{clearTimeout(timer);if(deadline!==undefined)clearTimeout(deadline);controller.abort();};
  },[open,term]);
  function choose(place:MarketplacePlace){
    setText(place.name);setOpen(false);setRemote([]);setActive(-1);
  }
  return <div className="relative min-w-0">
    <label htmlFor={id} className="block text-xs font-semibold">{label}</label>
    <input id={id} name="q" type="search" role="combobox" aria-autocomplete="list"
      aria-expanded={open&&items.length>0} aria-controls={id+"-options"}
      aria-activedescendant={open&&items[active]?id+"-"+active:undefined}
      aria-describedby={id+"-hint"} value={text} maxLength={100} required autoComplete="off"
      className={field} placeholder={label}
      onFocus={()=>setOpen(true)}
      onBlur={()=>{setOpen(false);setActive(-1);setRemote([]);}}
      onChange={event=>{setText(event.target.value);setRemote([]);setActive(-1);setOpen(true);}}
      onKeyDown={event=>{
        if(event.key==="Escape"){setOpen(false);setActive(-1);return;}
        if((event.key==="ArrowDown"||event.key==="ArrowUp")&&items.length){
          event.preventDefault();setOpen(true);
          setActive(index=>index<0?(event.key==="ArrowDown"?0:items.length-1):(index+(event.key==="ArrowDown"?1:items.length-1))%items.length);
        }
        if(event.key==="Enter"&&open&&items[active]){event.preventDefault();choose(items[active]);}
      }}/>
    <p id={id+"-hint"} className="mt-1 text-xs text-[var(--text-soft)]">Choose a suggested city or enter your own keyword.</p>
    <div id={id+"-options"} role="listbox" aria-label={label+" city suggestions"} hidden={!open||!items.length}
      className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-lg">
      {items.map((place,index)=><button key={place.countryCode+":"+place.name} id={id+"-"+index} type="button" role="option"
        aria-selected={active===index} tabIndex={-1} onPointerDown={event=>event.preventDefault()} onClick={()=>choose(place)}
        className="block w-full px-3 py-2 text-left text-sm text-[var(--text)] hover:bg-[var(--bg)]">
        <strong>{place.name} · {place.countryCode}</strong>
      </button>)}
    </div>
  </div>;
}
