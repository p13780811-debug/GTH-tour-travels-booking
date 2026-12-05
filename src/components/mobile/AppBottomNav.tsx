"use client";

import {useState} from "react";
import Link from "next/link";
import {BriefcaseBusiness,Compass,Grid2X2,Plane,Ticket} from "lucide-react";
import AppSheet from "./AppSheet";
import AppText from "./AppText";
import {mobileWebService} from "@/lib/mobile/app-dashboard";

const business=[["/app/property","Real Estate"],["/app/tenders","Tenders"],["/app/services/property-registry","Project registry"],["/app/tenders/quote","Tender assistance"]];
const menu=[["/app/board","Research Desk"],["/app/explore","All services"],["/app/destinations","Destinations"],["/app/packages","Trip planner"],["/app/services/transfers","Transfers"],["/app/services/cruises","Cruises"],["/app/services/contact","Contact GTH PRO"]];

export default function AppBottomNav({pathname}:{pathname:string}){
 const [panel,setPanel]=useState<"business"|"menu"|null>(null);
 const service=pathname.startsWith("/app/services/")?mobileWebService(pathname.split("/")[3]):null;
 const isBusiness=/^\/app\/(?:property|tenders)(?:\/|$)/.test(pathname)||service?.pillar==="property"||service?.pillar==="tender";
 const isStadium=service?.pillar==="tickets";
 const isExplore=pathname==="/app"||pathname.startsWith("/app/destinations");
 const isMenu=pathname==="/app/board"||pathname==="/app/explore";
 const activeId=isBusiness?"business":isStadium?"stadiums":isMenu?"menu":isExplore?"explore":"travel";
 const tabs=[
  {id:"explore",label:"Explore",text:"explore",href:"/app",Icon:Compass},
  {id:"travel",label:"Flights",text:"flights",href:"/app/flights",Icon:Plane},
  {id:"stadiums",label:"Stadiums",text:"stadiums",href:"/app/services/stadiums",Icon:Ticket},
  {id:"business",label:"Property and Tenders",text:"business",Icon:BriefcaseBusiness},
  {id:"menu",label:"Menu and saved research",text:"menu",Icon:Grid2X2},
 ] as const;
 return <>
  <nav aria-label="GTH PRO app navigation" className="gth-app-navigation fixed inset-x-0 bottom-0 z-[180] border-t border-[var(--border)] bg-[var(--card)] pb-[env(safe-area-inset-bottom,0px)] text-[var(--text)] shadow-[var(--shadow)] backdrop-blur-xl md:hidden">
   <div className="mx-auto grid max-w-lg grid-cols-5 px-2">{tabs.map(tab=>{
    const active=tab.id===activeId;
    const className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-0 px-1 py-2 text-[10px] focus:outline-none! focus-visible:outline-2! focus-visible:outline-solid! focus-visible:outline-[var(--gold)]! focus-visible:outline-offset-[-4px]! "+(active?"font-bold text-[var(--text)]":"font-medium text-[var(--text-soft)]");
    const content=<><tab.Icon size={20} aria-hidden="true" className={active?"text-[var(--gold)]":undefined}/><span className="max-w-full whitespace-nowrap"><AppText id={tab.text}/></span></>;
    return "href" in tab?<Link key={tab.id} href={tab.href} prefetch={false} aria-label={tab.label} aria-current={active?"page":undefined} className={className}>{content}</Link>:<button key={tab.id} type="button" aria-label={tab.label} aria-current={active?"page":undefined} aria-haspopup="dialog" aria-expanded={panel===tab.id} className={className} onClick={()=>setPanel(tab.id)}>{content}</button>;
   })}</div>
  </nav>
  <AppSheet title={panel==="business"?"Property & Tenders":"Your GTH PRO"} open={panel!==null} onClose={()=>setPanel(null)}>
   <nav aria-label="App shortcuts" className="grid grid-cols-2 gap-2">{(panel==="business"?business:menu).map(([href,label])=><Link key={href} href={href} prefetch={false} onClick={()=>setPanel(null)} className="gth-glass flex min-h-16 items-center rounded-xl p-4 text-sm font-semibold">{label}</Link>)}</nav>
  </AppSheet>
 </>;
}
