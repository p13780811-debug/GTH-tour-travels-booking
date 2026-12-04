"use client";
import Link from "next/link";
import {useAppExperience,AppAreaTrigger,AppMissionTrigger} from "./AppExperienceProvider";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";
import {EXPERIENCE_BUDGETS} from "@/lib/mobile/mission-context";
import useAppDisplay from "./useAppDisplay";
export default function AppSmartIntents({expanded=false,onToggle}:{expanded?:boolean;onToggle:()=>void}){
 const experience=useAppExperience(),area=experience?.area,{currency}=useAppDisplay();
 const tender="/app/tenders?"+new URLSearchParams({category:"works",...(area?.country?{country:area.country}:{})});
 const pill=APP_QUIET_PILL+" inline-flex min-h-11 min-w-0 shrink-0 basis-[calc((100%_-_0.5rem)/2)] snap-start items-center justify-center gap-1 px-2 text-[10px] font-semibold whitespace-nowrap min-[360px]:text-[11px] sm:basis-auto";
 const money=(amount:number)=>new Intl.NumberFormat("en",{style:"currency",currency,maximumFractionDigits:0}).format(amount);
 return <div data-app-intents className="mt-2">
  <div role="navigation" aria-label="Smart suggestions" className="flex snap-x snap-mandatory gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
   <AppAreaTrigger className={pill}/><AppMissionTrigger purpose="stay" className={pill}>Plan a local stay</AppMissionTrigger><Link href={tender} prefetch={false} className={pill}>Construction tenders</Link><button type="button" aria-expanded={expanded} onClick={onToggle} className={pill}>{expanded?"Hide ideas":"More ideas"}</button>
  </div>
  {expanded&&<section aria-label="Visual search intents" className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
   <div className="flex items-center justify-between gap-2"><h3 className="text-xs font-semibold">Choose your purpose</h3></div>
   <div className="grid grid-cols-2 gap-2"><AppMissionTrigger purpose="matchday" className={pill}>Match days</AppMissionTrigger><AppMissionTrigger purpose="business" className={pill}>Business visit</AppMissionTrigger><Link href={"/app/property"+(area?.city?"?"+new URLSearchParams({city:area.city}):"")} prefetch={false} className={pill}>Property research</Link><Link href={"/app/tenders"+(area?.country?"?"+new URLSearchParams({country:area.country}):"")} prefetch={false} className={pill}>Country tenders</Link></div>
   <h3 className="mt-4 text-xs font-semibold">Listed experience budget · {currency}</h3>
   {area?.country&&area.city?<div className="mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{(EXPERIENCE_BUDGETS[currency]||[]).map(amount=><Link key={amount} href={"/app?"+new URLSearchParams({country:area.country,city:area.city,maxPrice:String(amount),currency})+"#app-supplier-tours"} prefetch={false} className={pill}>Under {money(amount)}</Link>)}</div>:<AppAreaTrigger className={pill+" mt-2"}/>}
   <p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">Filters supplier-listed experience prices in {currency} for your chosen city. Availability and final totals are confirmed by the provider.</p>
  </section>}
 </div>;
}
