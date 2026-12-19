"use client";

import {usePathname} from "next/navigation";
import {useEffect,useState,type ReactNode} from "react";
import type {Placement} from "./catalog";

// Preserve nested booking, account and operational screens in the same layout.
export default function PublicShelf({page,children}:{page:Placement;children:ReactNode}){
  const path=usePathname();
  if(!path)return null;
  const [root,section,detail,extra]=path.split("/").filter(Boolean);
  if(root!==page||extra)return null;
  if(!section)return children;
  if(detail)return (page==="travel"&&section==="airports")||
    (page==="hotels"&&["profiles","explore"].includes(section))?children:null;
  if(["admin","checkout","auth","login","account","saved","profile","booking","book","direct","partner",
    "list-your-property","results","stay","search","workspace","post-property","claims-review","claim-project",
    "media-review","broker-catalog","mini-catalog","mobile","nri-shortlist","portfolio","assistant","progress"].includes(section))return null;
  return children;
}

// The existing page owns its photos. Fill the rail from the remaining reviewed
// candidates, including when a streamed gallery arrives after hydration.
export function UniqueRail({urls,children}:{urls:string[];children:ReactNode[]}){
  const path=usePathname();
  const [taken,setTaken]=useState<string[]>([]);
  useEffect(()=>{
    function scan(){
      const used=new Set<string>();
      for(const img of document.images){
        if(img.closest("[data-visual-marketplace]"))continue;
        const src=img.currentSrc||img.src;
        if(!src)continue;
        try{
          const url=new URL(src,document.baseURI);
          used.add(url.pathname==="/_next/image"?url.searchParams.get("url")||"":url.pathname);
        }catch{continue;}
      }
      const next=urls.filter(url=>used.has(url));
      setTaken(old=>old.join()===next.join()?old:next);
    }
    scan();
    const observer=new MutationObserver(records=>{
      if(records.some(({target})=>target instanceof Element&&!target.closest("[data-visual-marketplace]")))scan();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src","srcset"]});
    return ()=>observer.disconnect();
  },[path,urls]);
  return children.filter((_,index)=>!taken.includes(urls[index])).slice(0,6);
}
