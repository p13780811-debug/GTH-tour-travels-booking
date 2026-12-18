import Image from "next/image";
import {ArrowUpRight,Ticket} from "lucide-react";
import MarketplaceRail from "@/components/travel/MarketplaceRail";
import {railPasses,railPassHandoffHref,type RailPassId} from "@/lib/travel/transport-console-data";
import {visualPartnerHref} from "@/lib/travel/partner-banners";
import styles from "./rail.module.css";

const journeys = [
  ["Paris","France","Seine cruises"],["Bangkok","Thailand","Temple tours"],
  ["Vienna","Austria","Classical concerts"],["Singapore","Singapore","Garden tickets"],
  ["Prague","Czechia","Old Town walks"],["Lisbon","Portugal","Food tours"],
  ["Shanghai","China","River cruises"],["Barcelona","Spain","Architecture tours"],
  ["Oslo","Norway","Fjord cruises"],["Kolkata","India","Heritage walks"]
] as const;
const covers:Record<RailPassId,string>={japan:"tokyo",eurail:"amsterdam",swiss:"zurich",korail:"seoul"};
const sights = [
  ["Mumbai","India","Gateway of India"],["Rome","Italy","Colosseum"],
  ["Delhi","India","Red Fort"],["London","United Kingdom","Palace of Westminster"],
  ["Amritsar","India","Golden Temple"],["Athens","Greece","Acropolis"]
] as const;
const outbound={target:"_blank",rel:"sponsored noopener noreferrer"};
function experiences(items:readonly (readonly [string,string,string])[],panoramic=false){
  return items.map(([city,country,title])=><a key={city} {...outbound}
    className={panoramic?styles.banner:styles.sight}
    href={visualPartnerHref(["India","Singapore","China","Thailand"].includes(country)?"klook":"guide",city,country,title)}>
    <Image src={"/images/cities/"+city.toLowerCase()+".jpg"} alt="" fill sizes="(max-width:640px) 83vw, 410px" className="object-cover"/>
    <span className={"gth-glass "+styles.caption}><small>{city}</small><strong>{title} <ArrowUpRight size={17}/></strong></span>
  </a>);
}
export function RailDiscovery(){
  return <div className={styles.content}>
    <MarketplaceRail title="Make a stop along the way" rotate>{experiences(journeys,true)}</MarketplaceRail>
    <MarketplaceRail title="Rail passes by region">
      {railPasses.map(pass=><a key={pass.id} className={"gth-glass "+styles.pass} href={railPassHandoffHref(pass.id)} {...outbound}>
        <Image src={pass.id==="japan"?"/images/locations/tokyo--1.webp":"/images/cities/"+covers[pass.id]+".jpg"} alt="" width={480} height={270}/>
        <span><small>{pass.region}</small><strong>{pass.name}</strong>{pass.note}</span>
        <b><Ticket size={18}/> View pass <ArrowUpRight size={16}/></b>
      </a>)}
    </MarketplaceRail>
    <p data-nosnippet="" className="text-xs text-[var(--text-soft)]">Partner bookings may earn us a commission. <a href="/affiliate-disclosure" className="underline">How it works</a></p>
  </div>;
}
export function RailSights(){
  return <div className={styles.content}><MarketplaceRail title="Top sights to explore">{experiences(sights)}</MarketplaceRail></div>;
}
