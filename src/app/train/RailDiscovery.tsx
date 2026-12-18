import Image from "next/image";
import {ArrowUpRight,Ticket} from "lucide-react";
import MarketplaceRail from "@/components/travel/MarketplaceRail";
import {railPasses,railPassHandoffHref,type RailPassId} from "@/lib/travel/transport-console-data";

import styles from "@/components/travel/TransportDiscovery.module.css";

const covers:Record<RailPassId,string>={japan:"tokyo",eurail:"amsterdam",swiss:"zurich",korail:"seoul"};
const outbound={target:"_blank",rel:"sponsored noopener noreferrer"};
export function RailDiscovery(){
  return <div className={styles.content}>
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
