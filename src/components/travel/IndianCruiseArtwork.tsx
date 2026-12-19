"use client";

import Image from "next/image";
import {useEffect,useRef,useState,type ReactNode} from "react";
import backup from "@/data/indian-cruise-illustration.json";

type Failed={source:string|null;fallback:boolean};

export default function IndianCruiseArtwork({source,alt,caption,children}:{
 source:string|null;alt:string;caption:string;children?:ReactNode;
}){
 const imageRef=useRef<HTMLImageElement>(null);
 const [failed,setFailed]=useState<Failed|null>(null);
 const usingBackup=!source||failed?.source===source;
 const hidden=usingBackup&&failed?.source===source&&failed.fallback;
 const selected=hidden?null:usingBackup?backup.path:source;
 useEffect(()=>{
  const node=imageRef.current;
  if(!node?.complete||node.naturalWidth>0||!selected)return;
  // A failed SSR request can finish before React hydrates its onError listener.
  const frame=requestAnimationFrame(()=>setFailed({source,fallback:usingBackup}));
  return ()=>cancelAnimationFrame(frame);
 },[source,selected,usingBackup]);
 if(!selected)return null;
 return <>
  <div className="relative aspect-[16/9] overflow-hidden bg-[var(--bg)]">
   {usingBackup?<div className="absolute inset-0 grid place-items-center">
    <Image key={selected} ref={imageRef} src={selected} alt={backup.alt} width={backup.width} height={backup.height}
     unoptimized className="h-auto max-w-[70%] rounded-lg"
     onError={()=>setFailed({source,fallback:true})}/>
   </div>:<Image key={selected} ref={imageRef} src={selected} alt={alt} fill unoptimized
    sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
    className="object-cover" onError={()=>setFailed({source,fallback:false})}/>}
   {children}
  </div>
  <p className="px-5 pt-3 text-xs leading-5 text-[var(--text-soft)]">{usingBackup?backup.label:caption}</p>
 </>;
}
