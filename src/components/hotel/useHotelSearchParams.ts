"use client";
import {useMemo,useSyncExternalStore} from "react";
import {usePathname,useSearchParams} from "next/navigation";

// The app hotel shell is force-static. Next can supply an empty search
// parameter context for that initial render even when the URL has a query.
// The browser address is authoritative after hydration; retain Next's
// navigation subscription and listen to back/forward changes as well.
function subscribe(notify:()=>void){
 window.addEventListener("popstate",notify);
 return ()=>window.removeEventListener("popstate",notify);
}
function browserQuery(){return window.location.search;}
export function useHotelSearchParams(){
 const next=useSearchParams();
 const pathname=usePathname();
 const query=useSyncExternalStore(subscribe,browserQuery,()=>next.toString());
 return useMemo(()=>new URLSearchParams(query),[query,next,pathname]);
}
