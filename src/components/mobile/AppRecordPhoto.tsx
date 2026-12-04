"use client";
import {useEffect,useRef,useState} from "react";
import {ImageOff} from "lucide-react";

/** Only the source photograph selected for this record. No stock/AI fallback. */
export default function AppRecordPhoto({source,title}:{source:string|null;title:string}){
 const image=useRef<HTMLImageElement>(null),[failed,setFailed]=useState<string|null>(null);
 useEffect(()=>{if(source&&image.current?.complete&&image.current.naturalWidth===0)setFailed(source);},[source]);
 return source&&failed!==source?<img ref={image} src={source} alt={title} loading="lazy" decoding="async" width={960} height={540} onError={()=>setFailed(source)} className="absolute inset-0 h-full w-full object-cover"/>:<span className="flex h-full min-h-24 items-center justify-center gap-2 p-3 text-xs text-[var(--text-soft)]"><ImageOff size={19} aria-hidden="true"/><span className="sr-only">{title}: photograph unavailable</span></span>;
}
