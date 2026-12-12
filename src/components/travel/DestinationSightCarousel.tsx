"use client";
import {useRef,useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import styles from "./DestinationSightCarousel.module.css";
type Card={id:string;title:string;image:string;category:string;href:string};
export default function DestinationSightCarousel({city,cards}:{city:string;cards:Card[]}){
 const rail=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState<string[]>([]);
 const visible=cards.filter(card=>!failed.includes(card.image));
 const move=(direction:number)=>{const node=rail.current;if(node)node.scrollBy({left:direction*node.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
 if(!visible.length)return null;
 return <section aria-label={"Top sights and experiences in "+city} className="min-w-0">
  <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
   <h2 className="text-xl font-bold sm:text-2xl">Top Sights &amp; Experiences in {city}</h2>
   <div className="flex gap-2">
    <button type="button" aria-label="Previous sights" onClick={()=>move(-1)} className="gth-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl"><ChevronLeft size={20}/></button>
    <button type="button" aria-label="Next sights" onClick={()=>move(1)} className="gth-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl"><ChevronRight size={20}/></button>
   </div>
  </header>
  <div ref={rail} className={styles.rail}>
   {visible.map(card=><a key={card.id} href={card.href} target="_blank" rel="noopener noreferrer sponsored" className={styles.card}>
    {/* Native remote photo: no optimizer request or invented fallback. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={card.image} alt={card.title} loading="lazy" decoding="async" onError={()=>setFailed(old=>[...old,card.image])} className={styles.photo}/>
    <span className={styles.badge}>{city} · {card.category}</span>
    <span className={styles.caption}><strong>{card.title}</strong><span>Explore booking options →</span></span>
   </a>)}
  </div>
 </section>;
}
