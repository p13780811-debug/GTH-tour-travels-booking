"use client";
import Image from "next/image";
import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowUpRight} from "lucide-react";
import TripAffiliateWidgets from "@/components/travel/TripAffiliateWidgets";
import PortalCarousel from "@/components/real-estate/PortalCarousel";
import {dealCategories,fallbackDeals,interleaveDeals,type DealCard,type DealCategory} from "@/lib/travel/deals-catalog";

const initial=interleaveDeals(fallbackDeals());
let feed:Promise<DealCard[]>|undefined;
function getOffers(){
 if(!feed){
  feed=fetch("/api/deals",{credentials:"omit",signal:AbortSignal.timeout(6500)})
   .then(async r=>{if(!r.ok)throw Error("Deals unavailable");const data=await r.json();if(!Array.isArray(data.offers)||!data.offers.length)throw Error("No offers");return data.offers as DealCard[];})
   .catch(()=>initial).finally(()=>{feed=undefined;});
 }
 return feed;
}
function DealTile({offer}:{offer:DealCard}){
 return <article className="grid min-h-44 min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
  <div className="flex min-w-0 flex-col items-start p-4">
   <p className="text-xs font-semibold text-[var(--gold)]">{offer.category} · {offer.partner}</p>
   <h3 className="mt-2 break-words text-lg font-bold sm:text-xl">{offer.title}</h3>
   <p className="mt-2 break-words text-xs leading-5 text-[var(--text-soft)]">{offer.description}</p>
   {offer.kind==="promo_code"&&offer.code&&<p className="mt-2 break-all text-sm font-semibold">Code: {offer.code} · Expires {offer.expiresAt?.slice(0,10)}</p>}
   <a href={offer.href} target="_blank" rel="sponsored nofollow noopener noreferrer" className="gth-btn-gold mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-xs font-semibold">{offer.kind==="promo_code"?"Check eligibility":"Explore options"}<ArrowUpRight size={15} aria-hidden="true"/></a>
  </div>
  <div className="relative min-w-0"><Image src={offer.image} alt="" fill sizes="(max-width:640px) 36vw,240px" className="object-cover"/></div>
 </article>;
}
export default function PartnerDeals({wall=false}:{wall?:boolean}){
 const [offers,setOffers]=useState(initial),[category,setCategory]=useState<DealCategory|"All">("All");
 useEffect(()=>{let active=true;getOffers().then(rows=>{if(active)setOffers(rows);});return()=>{active=false;};},[]);
 const visible=offers.filter(o=>(category==="All"||o.category===category)&&(!o.expiresAt||Date.parse(o.expiresAt)>Date.now()));
 return <section aria-label="Travel partner offers" className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 text-[var(--text)] sm:px-6">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold text-[var(--text)] sm:text-2xl">Travel partner offers</h2>{!wall&&<Link href="/travel/deals" className="text-sm font-semibold text-[var(--gold)]">All offers <ArrowUpRight className="inline" size={15}/></Link>}</div>
  <p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">Affiliate referrals and supplier searches. Discount codes appear only when authorised; final price and availability are confirmed by the provider.</p>
  {wall&&<div role="group" aria-label="Filter partner offers" className="my-4 flex gap-2 overflow-x-auto scrollbar-hide pb-2">{(["All",...dealCategories] as const).map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)} className={"min-h-11 shrink-0 rounded-full border px-4 text-xs font-semibold "+(category===c?"border-[var(--gold)] bg-[var(--card)]":"border-[var(--border)]")}>{c}</button>)}</div>}
  <div className="mt-4">{wall?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map(offer=><DealTile key={offer.id} offer={offer}/>)}</div>:<PortalCarousel label="Partner offers" slides={visible.map(offer=>({id:offer.id,label:offer.title,content:<DealTile offer={offer}/>}))}/>}</div>
  <TripAffiliateWidgets tools={wall}/>
 </section>;
}
