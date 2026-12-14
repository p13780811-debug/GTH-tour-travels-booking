"use client";
import {isIllustrativeVisual} from "@/lib/destinations/visual-media";

import {useEffect,useRef,useState} from "react";

export default function DiscoveryCardPhoto({source,fallback,title}:{source:string|null;fallback?:string;title:string}){
 const imageRef=useRef<HTMLImageElement>(null);
 const [failedSource,setFailedSource]=useState<string|null>(null);
 const failed=source!==null&&failedSource===source;
 const image=!failed&&source?source:fallback;
 useEffect(()=>{
  // An SSR image may fail before React attaches its error handler.
  // Check the native image state after hydration as well as onError.
  const node=imageRef.current;
  if(source&&!failed&&node?.complete&&node.naturalWidth===0)setFailedSource(source);
 },[source,failed]);
 if(!image)return null;
 return <><img ref={imageRef} src={image} alt={source&&!failed&&!isIllustrativeVisual(image)?title:""} loading="lazy" width={960} height={540} className="absolute inset-0 h-full w-full object-cover" onError={()=>{if(source&&!failed)setFailedSource(source);}}/>{(!source||failed||isIllustrativeVisual(image))&&<span className="absolute bottom-1 left-1 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Destination illustration</span>}</>;
}
