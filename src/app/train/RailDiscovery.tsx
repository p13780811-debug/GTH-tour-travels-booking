import Image from "next/image";
import {ArrowUpRight,Ticket} from "lucide-react";
import MarketplaceRail from "@/components/travel/MarketplaceRail";
import {railPasses,railPassHandoffHref} from "@/lib/travel/transport-console-data";

import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {railPassEditorialCovers} from "@/lib/travel/rail-pass-editorial-media";
import styles from "@/components/travel/TransportDiscovery.module.css";

const outbound={target:"_blank",rel:"sponsored noopener noreferrer"};
export function RailDiscovery({reservedPhotos}:{reservedPhotos:readonly string[]}){
  const media=createMediaResolverSession(reservedPhotos);
  return <div className={styles.content}>
    <MarketplaceRail title="Rail passes by region">
      {railPasses.map(pass=>{
        const cover=media.claimExisting("rail-pass:"+pass.id,[railPassEditorialCovers[pass.id]]);
        return <a key={pass.id} className={"gth-glass "+styles.pass} href={railPassHandoffHref(pass.id)} {...outbound}>
        {cover&&<Image src={cover} alt="" width={480} height={270}/>}
        <span><small>{pass.region}</small><strong>{pass.name}</strong>{pass.note}</span>
        <b><Ticket size={18}/> View pass <ArrowUpRight size={16}/></b>
      </a>;})}
    </MarketplaceRail>
    <p data-nosnippet="" className="text-xs text-[var(--text-soft)]">Partner bookings may earn us a commission. <a href="/affiliate-disclosure" className="underline">How it works</a></p>
  </div>;
}
