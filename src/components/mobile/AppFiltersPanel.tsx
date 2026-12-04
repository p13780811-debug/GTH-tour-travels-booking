"use client";
import {useState,type ReactNode} from "react";
import {SlidersHorizontal} from "lucide-react";
import AppSheet from "./AppSheet";
import useAppDisplay from "./useAppDisplay";

/** Kept in the existing form DOM so closing the sheet never drops filter values. */
export default function AppFiltersPanel({active,children}:{active:boolean;children:ReactNode}){
 const [open,setOpen]=useState(false),{ready}=useAppDisplay();
 return <div className="gth-app-advanced-filters col-span-2 min-w-0"><button type="button" disabled={!ready} aria-label="Refine filters" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)} className="gth-glass inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold"><SlidersHorizontal size={16} aria-hidden="true"/>Filters{active?" · Active":""}</button><AppSheet title="Refine your search" open={open} onClose={()=>setOpen(false)} keepMounted><div className="grid gap-4 sm:grid-cols-2">{children}</div><button type="submit" className="gth-btn-gold mt-4 min-h-11 w-full">Apply filters</button></AppSheet></div>;
}
