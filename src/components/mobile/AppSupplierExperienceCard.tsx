"use client";
import {useState} from "react";
import SupplierTourCard from "@/components/tours/SupplierTourCard";
import type {SupplierProduct} from "@/lib/tours/supplier-products";
import {plainTap,useAppExperience} from "./AppExperienceProvider";
import AppTrustLine from "./AppTrustLine";
export default function AppSupplierExperienceCard({product,displayImage=product.image}:{product:SupplierProduct;displayImage?:string|null}){
 const experience=useAppExperience(),[failed,setFailed]=useState<string|null>(null);
 if(failed===product.image)return null;
 let price="";if(product.price!==null)try{price=new Intl.NumberFormat("en",{style:"currency",currency:product.currency,currencyDisplay:"code",maximumFractionDigits:2}).format(product.price);}catch{}
 return <div className="relative" onErrorCapture={event=>{if(event.target instanceof HTMLImageElement&&event.target.src===product.image)setFailed(product.image);}} onClickCapture={event=>{const anchor=(event.target as HTMLElement).closest?.("a");if(experience&&plainTap(event)&&anchor?.getAttribute("aria-label")==="View "+product.title){event.preventDefault();event.stopPropagation();experience.product(product);}}}>
  <SupplierTourCard product={product} displayImage={displayImage}/>
  {price&&displayImage&&<span data-source-price className="pointer-events-none absolute left-2 top-2 max-w-[calc(100%_-_1rem)] rounded-lg border border-[var(--border)] bg-[var(--bg)]/95 px-2 py-1 text-[11px] font-semibold text-[var(--text)] backdrop-blur-md">{price}<small className="block text-[9px] font-normal text-[var(--text-soft)]">Supplier-listed</small></span>}
  <button type="button" aria-haspopup="dialog" aria-label={"Preview "+product.title} onClick={()=>experience?.product(product)} className="inline-flex min-h-11 w-full items-center justify-center text-xs font-semibold underline">Quick preview</button>
  <AppTrustLine/>
 </div>;
}
