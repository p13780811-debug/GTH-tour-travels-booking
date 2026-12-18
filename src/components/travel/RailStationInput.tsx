"use client";
import {useEffect,useId,useRef,useState,type KeyboardEvent} from "react";
import {lookupRailStation,railOptionTitle,railStationLabel,railStationSuggestions,railStationValue,type RailStation} from "@/lib/travel/rail-stations";

export default function RailStationInput({name,label,value,onValue,stations,className}:{
 name:"from"|"to";label:string;value:string;onValue:(value:string)=>void;stations:readonly RailStation[];className:string;
}){
 const id=useId();
 const node=useRef<HTMLInputElement>(null);
 const [draft,setDraft]=useState("");
 const [expanded,setExpanded]=useState(false);
 const [index,setIndex]=useState(-1);
 const chosen=lookupRailStation(value,stations);
 const rows=expanded?railStationSuggestions(draft,stations):[];
 useEffect(()=>{
  if(chosen)setDraft(railStationLabel(chosen));
  else if(value)setDraft(value);
 },[value,chosen]);
 useEffect(()=>{node.current?.setCustomValidity(chosen?"":"Choose a railway station from the suggestions.");},[chosen]);
 function choose(s:RailStation){
  setDraft(railStationLabel(s));onValue(railStationValue(s));node.current?.setCustomValidity("");
  setExpanded(false);setIndex(-1);
 }
 function key(event:KeyboardEvent<HTMLInputElement>){
  if(event.key==="Escape"){setExpanded(false);setIndex(-1);return;}
  if(event.key==="ArrowDown"||event.key==="ArrowUp"){
   if(!rows.length)return;
   event.preventDefault();
   setIndex(i=>event.key==="ArrowDown"?(i+1)%rows.length:(i<=0?rows.length-1:i-1));return;
  }
  if(event.key==="Enter"&&expanded&&index>=0&&rows[index]){
   event.preventDefault();choose(rows[index]);
  }
 }
 return <div className="relative min-w-0">
  <input type="hidden" name={name} value={chosen?railStationValue(chosen):""}/>
  <input ref={node} type="text" aria-label={label} role="combobox" aria-autocomplete="list"
   aria-expanded={rows.length>0} aria-controls={id} aria-activedescendant={index>=0&&rows[index]?id+"-"+index:undefined}
   required autoComplete="off" maxLength={74} placeholder="City, station or code" className={className} value={draft}
   onFocus={()=>setExpanded(!chosen)} onBlur={()=>setExpanded(false)} onKeyDown={key}
   onChange={e=>{setDraft(e.target.value);onValue("");e.target.setCustomValidity("Choose a railway station from the suggestions.");setExpanded(true);setIndex(-1);}}/>
  {rows.length>0&&<ul id={id} role="listbox" aria-label={label+" suggestions"}
   className="absolute z-20 mt-1 max-h-64 w-full min-w-44 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--card)] p-1 shadow-lg">
   {rows.map((s,i)=><li key={railStationValue(s)} id={id+"-"+i} role="option" aria-selected={i===index}
    onMouseDown={e=>e.preventDefault()} onClick={()=>choose(s)}
    className={"cursor-pointer rounded-md px-2 py-2 text-sm "+(i===index?"bg-[var(--bg-soft)]":"hover:bg-[var(--bg-soft)]")}>
    <span className="block font-semibold">{railOptionTitle(s)}</span>
    {s.area&&<span className="block text-xs text-[var(--text-soft)]">{s.area}</span>}
   </li>)}
  </ul>}
 </div>;
}
