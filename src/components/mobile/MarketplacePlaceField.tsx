"use client";
import {useEffect,useId,useState} from "react";
import {localMarketplacePlaces,mergeMarketplacePlaces,type MarketplacePlace} from "@/lib/travel/marketplace-places";
export default function MarketplacePlaceField({name,label,airport=false,worldwideAirport=false,ground=false,field,placeholder,initialPlace,suggestedLocation,onPlaceChange,initialText,extraPlaces,reviewedOnly=false}:{name:string;label:string;airport?:boolean;worldwideAirport?:boolean;ground?:boolean;field:string;placeholder?:string;initialPlace?:MarketplacePlace;suggestedLocation?:{city:string;country:string}|null;onPlaceChange?:(place:MarketplacePlace|null)=>void;initialText?:string;extraPlaces?:readonly MarketplacePlace[];reviewedOnly?:boolean}){
 const id=useId(),[text,setText]=useState(initialPlace?initialPlace.name+" ("+(initialPlace.code||initialPlace.countryCode)+")":initialText??""),[picked,setPicked]=useState<MarketplacePlace|null>(initialPlace??null),[open,setOpen]=useState(false),[active,setActive]=useState(-1),[remote,setRemote]=useState<MarketplacePlace[]>([]);
 const needle=text.normalize("NFKC").trim().toLocaleLowerCase("en");
 const reviewed=needle.length>=2&&needle.length<=70&&!airport&&!worldwideAirport?(extraPlaces??[]).filter(place=>place.name.toLocaleLowerCase("en").startsWith(needle)).slice(0,8):[];
 const local=reviewedOnly?reviewed:worldwideAirport?[]:mergeMarketplacePlaces(reviewed,localMarketplacePlaces(text,airport));
 const items=mergeMarketplacePlaces(local,reviewedOnly?[]:remote);
 const suggested=suggestedLocation?localMarketplacePlaces(suggestedLocation.city,airport).filter(p=>p.countryCode===suggestedLocation.country&&p.name.toLowerCase()===suggestedLocation.city.toLowerCase()):[];
 useEffect(()=>{
  setRemote([]);if(reviewedOnly||picked||!open||text.trim().length<2)return;
  const controller=new AbortController();
  const timer=setTimeout(async()=>{const deadline=setTimeout(()=>controller.abort(),2500);try{
    const response=await fetch((worldwideAirport?"/api/flights/airport-search?":"/api/marketplace/places?")+new URLSearchParams({q:text.trim(),...(airport&&!worldwideAirport?{kind:"airport"}:{})}),{signal:controller.signal});
    if(response.ok){const value:unknown=await response.json();if(!controller.signal.aborted)setRemote(mergeMarketplacePlaces([],value));}
   }catch{}finally{clearTimeout(deadline);}},300);
  return()=>{clearTimeout(timer);controller.abort();};
 },[text,open,picked,airport,worldwideAirport,reviewedOnly]);
 function select(item:MarketplacePlace){setPicked(item);setText(item.name+" ("+(item.code||item.countryCode)+")");setOpen(false);setActive(-1);onPlaceChange?.(item);}
 return <div className="relative min-w-0">
  <label htmlFor={id} className="block text-xs font-semibold">{label}</label>
  <input id={id} role="combobox" aria-autocomplete="list" aria-expanded={open&&items.length>0} aria-controls={id+"-options"} aria-activedescendant={open&&items[active]?id+"-"+active:undefined}
   className={field} value={text} maxLength={100} autoComplete="off" required placeholder={placeholder??(airport?"City or airport":"Search city")} aria-describedby={id+"-hint"} onFocus={()=>{if(!picked)setOpen(true);}} onBlur={()=>setOpen(false)}
   onChange={e=>{setText(e.target.value);setPicked(null);onPlaceChange?.(null);setRemote([]);setOpen(true);setActive(-1);}}
   onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);return;}if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);setActive(i=>items.length?(i<0?(e.key==="ArrowDown"?0:items.length-1):(i+(e.key==="ArrowDown"?1:items.length-1))%items.length):-1);}if(e.key==="Enter"&&open&&items[active]){e.preventDefault();select(items[active]);}}}
   onInvalid={e=>{if(!picked)e.currentTarget.setCustomValidity("Choose a location from the suggestions.");}}
   ref={node=>{if(node)node.setCustomValidity(picked?"":"Choose a location from the suggestions.");}}/>
  <p id={id+"-hint"} className="mt-1 text-xs text-[var(--text-soft)]">{picked?("Selected: "+picked.name+(picked.detail?" · "+picked.detail:"")):airport?"Choose an airport from suggestions.":"Choose a city and country from suggestions."}</p>
  {!picked&&!text&&suggestedLocation&&<button type="button" className="mt-1 text-xs text-[var(--text)] underline" onClick={()=>{if(suggested.length===1)select(suggested[0]);else if(!airport)select({name:suggestedLocation.city,countryCode:suggestedLocation.country});else{setText(suggestedLocation.city);setOpen(true);setActive(-1);}}}>Near {suggestedLocation.city} · choose {airport?"airport":"city"}</button>}
  <input type="hidden" name={name} value={picked?(airport?picked.code:ground?picked.name+", "+picked.countryCode:picked.name)||"":""}/>
  {name==="city"&&<input type="hidden" name="country" value={picked?.countryCode||""}/>}
  <div id={id+"-options"} role="listbox" aria-label={label+" suggestions"} hidden={!open||!items.length} className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-lg">
   {items.map((item,i)=><button type="button" role="option" aria-selected={i===active} id={id+"-"+i} key={item.code||item.countryCode+":"+item.name} tabIndex={-1} onPointerDown={e=>e.preventDefault()} onClick={()=>select(item)} className="block w-full px-3 py-2 text-left text-sm text-[var(--text)] hover:bg-[var(--bg)]">
    <strong>{item.name} · {item.code||item.countryCode}</strong>{item.detail&&<span className="block text-xs text-[var(--text-soft)]">{item.detail}</span>}
   </button>)}
  </div>
  {open&&text.trim().length>=2&&!items.length&&<p role="status" className="mt-1 text-xs text-[var(--text-soft)]">No matching suggestion yet. Refine the location name.</p>}
 </div>;
}
