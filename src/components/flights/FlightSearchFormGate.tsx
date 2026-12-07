"use client";
import {useSyncExternalStore,type ReactNode} from "react";
const subscribe=()=>()=>{};
export default function FlightSearchFormGate({children}:{children:ReactNode}){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 return <fieldset disabled={!ready} aria-busy={!ready} className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2 lg:grid-cols-4">{children}</fieldset>;
}
