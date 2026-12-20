import Link from "next/link";
import Image from "next/image";
import {ArrowUpRight} from "lucide-react";
import MarketplaceRail from "./MarketplaceRail";
import {journeyCityPhoto} from "@/lib/travel/journey-gallery-data";
import {visualPartnerHref} from "@/lib/travel/partner-banners";
import styles from "./TransportDiscovery.module.css";

const stops = [
  ["Paris","France","Seine cruises"],["Bangkok","Thailand","Temple tours"],
  ["Vienna","Austria","Classical concerts"],["Singapore","Singapore","Garden tickets"],
  ["Prague","Czechia","Old Town walks"],["Lisbon","Portugal","Food tours"],
  ["Shanghai","China","River cruises"],["Barcelona","Spain","Architecture tours"],
  ["Oslo","Norway","Fjord cruises"],["Kolkata","India","Heritage walks"]
] as const;
const landmarks = [
  ["Mumbai","India","Gateway of India"],["Rome","Italy","Colosseum"],
  ["Delhi","India","Red Fort"],["London","United Kingdom","Palace of Westminster"],
  ["Agra","India","Taj Mahal"],["Athens","Greece","Acropolis"],
  ["Budapest","Hungary","Fisherman’s Bastion"],["Amritsar","India","Golden Temple"],
  ["Hampi","India","Hampi heritage sites"]
] as const;
const outbound={target:"_blank",rel:"sponsored noopener noreferrer"};

type Mode = "train"|"bus"|"ferry"|"cars"|"transfer"|"cruise"|"flight"|"pass"|"airport-bus";
const campaigns:Record<Mode,readonly [string,string]> = {
  train:["Make a stop along the way","Rail tickets"],
  bus:["Explore by bus","Sightseeing bus tours"],
  ferry:["On the water","Boat trips"],
  cars:["Plan a road trip","Car rental"],
  transfer:["From the airport","Airport transfers"],
  cruise:["Cruises and boat tours","Sightseeing cruises"],
  flight:["After you land","Airport transfers"],
  pass:["Explore by rail","Rail passes"],
  "airport-bus":["Airport connections","Airport bus tickets"]
};
const coastal = [
  ["Dubai","United Arab Emirates","Marina cruises"],["Miami","United States","Bay cruises"],
  ["Amsterdam","Netherlands","Canal cruises"],["Hong Kong","Hong Kong","Harbour cruises"],
  ["Phuket","Thailand","Island boat trips"],["Singapore","Singapore","River cruises"],
  ["Bangkok","Thailand","Dinner cruises"],["Kochi","India","Backwater tours"],
  ["Barcelona","Spain","Sailing tours"],["Lisbon","Portugal","River cruises"]
] as const;
const alternatives = [
  ["Tokyo","Japan","Tokyo tours"],["Geneva","Switzerland","Lake cruises"],
  ["Copenhagen","Denmark","Canal tours"],["Oslo","Norway","Fjord cruises"],
  ["Stockholm","Sweden","Archipelago cruises"],["Vancouver","Canada","Harbour cruises"],
  ["Goa","India","River cruises"],["Toronto","Canada","Harbour cruises"],
  ["Helsinki","Finland","Harbour tours"]
] as const;
type Place=readonly [string,string,string];
const photo=(city:string)=>journeyCityPhoto(city.toLowerCase().replaceAll(" ","-"));
function card([city,country,title]:Place,banner:boolean){
  const asian=["India","Singapore","China","Thailand","Japan","Hong Kong"].includes(country);
  return <a key={city} {...outbound} className={banner?styles.banner:styles.sight}
    aria-label={"Search "+title+" in "+city}
    href={visualPartnerHref(asian?"klook":"guide",city,country,title)}>
    <Image src={photo(city)} alt="" fill sizes="(max-width:640px) 83vw, 410px" className="object-cover"/>
    <span className={"gth-glass "+styles.caption}><small>{city}</small><strong>{title} <ArrowUpRight size={17}/></strong></span>
  </a>;
}

const connections = [
  ["transfer","Airport taxis","/transfers"],["train","Trains","/train"],
  ["bus","Buses","/bus"],["ferry","Ferries","/ferry"],["cruise","Cruises","/cruises"],
  ["cars","Car rentals","/cars"],["hotel","Stays","/hotels"]
] as const;

type DiscoveryProps={mode:Mode;exclude?:readonly string[]};

/** Existing gallery artwork gets first claim; campaigns and sights then share one ledger. */
export function selectTransportDiscovery(mode:Mode,exclude:readonly string[]=[]){
  const [,query]=campaigns[mode];
  const water=mode==="ferry"||mode==="cruise";
  const blocked=new Set(exclude);
  const items:Place[]=[];
  for(const [city,country,title] of [...(water?coastal:stops),...alternatives]){
    if(blocked.has(photo(city)))continue;
    blocked.add(photo(city));
    items.push([city,country,water||mode==="train"?title:query]);
    if(items.length===10)break;
  }
  const sights=landmarks.filter(([city])=>!blocked.has(photo(city))).slice(0,6);
  return {items,sights};
}

export function TransportPromos({mode,exclude}:DiscoveryProps){
  const [heading]=campaigns[mode];
  const {items}=selectTransportDiscovery(mode,exclude);
  return <div className={styles.content}>
    <nav aria-label="Plan the next leg" className="flex max-w-full gap-2 overflow-x-auto scrollbar-hide py-2">
      {connections.filter(([id])=>id!==mode).map(([id,label,path])=>
        <Link key={id} href={path} prefetch={false} className="gth-glass inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--border)] px-4 text-sm font-semibold">
          {label} <ArrowUpRight size={15} aria-hidden="true"/>
        </Link>)}
    </nav>
    <MarketplaceRail key={mode} title={heading} rotate>{items.map(item=>card(item,true))}</MarketplaceRail>
  </div>;
}

export function TransportSights({mode,exclude}:DiscoveryProps){
  const {sights}=selectTransportDiscovery(mode,exclude);
  return <div className={styles.content}>
    <MarketplaceRail title="Top sights to explore">{sights.map(item=>card(item,false))}</MarketplaceRail>
  </div>;
}
