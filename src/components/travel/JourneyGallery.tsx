"use client";

import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,ChevronLeft,ChevronRight} from "lucide-react";
import {readTransportMarketplace,transportBookingHref} from "@/lib/travel/transport-marketplace-context";
import {journeyCityPhoto,journeyGalleryCollections,type JourneyGalleryMode,type JourneyGalleryStop} from "@/lib/travel/journey-gallery-data";
import styles from "./DestinationSightCarousel.module.css";

const primary = {train:"train",bus:"bus",ferry:"ferry",cars:"qeeq",transfers:"transfer"} as const;

export default function JourneyGallery({mode}:{mode:JourneyGalleryMode}) {
  const [title,feature,...cards]=journeyGalleryCollections[mode];
  const [trip,setTrip]=useState(()=>readTransportMarketplace({}).journey);
  const rail=useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState([false,true]);
  useEffect(()=>{
    const query=new URLSearchParams(window.location.search);
    const values=Object.fromEntries(["currency","locale","people","date","returnDate"]
      .filter(key=>query.getAll(key).length===1).map(key=>[key,query.get(key)]));
    setTrip(readTransportMarketplace(values).journey);
    const el=rail.current!;
    function measure(){
      const x=Math.abs(el.scrollLeft);
      const prev=x>1,next=x+el.clientWidth<el.scrollWidth-1;
      setEdges(old=>old[0]===prev&&old[1]===next?old:[prev,next]);
    }
    const observer=new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll",measure,{passive:true});
    measure();
    return ()=>{observer.disconnect();el.removeEventListener("scroll",measure);};
  },[]);
  function move(direction:number){
    const el=rail.current!;
    el.scrollBy({left:direction*el.clientWidth*.85*(getComputedStyle(el).direction==="rtl"?-1:1),
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  function tile([photo,label,to,from="",service=primary[mode]]:JourneyGalleryStop,banner=false){
    const region=mode==="train"&&!to.endsWith(", IN")?"worldwide":undefined;
    const href=transportBookingHref(service,{...trip,from,to},region);
    return <a key={photo} href={href} target="_blank" rel="noopener noreferrer"
      className={styles.card+" "+styles.link+(banner?" !aspect-auto min-h-52 sm:min-h-64":"")}>
      <img src={journeyCityPhoto(photo)} alt="" loading="lazy" decoding="async"
        className={styles.photo+(banner?" absolute inset-0":"")}/>
      {banner&&<span className={styles.badge}>{title}</span>}
      <span className={styles.caption}><strong>{label}</strong>
        <span>{mode==="cars"?"Compare rentals":mode==="transfers"?"Plan pickup":"Explore route"} <ArrowUpRight size={16} aria-hidden="true"/></span>
      </span>
    </a>;
  }
  return <section aria-label={title} data-journey-gallery={mode} className="mx-auto w-full min-w-0 max-w-7xl space-y-4 px-4 py-6 text-[var(--text)] sm:px-6">
    {tile(feature,true)}
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{mode==="cars"?"City rentals & fleet options":mode==="transfers"?"Choose your arrival airport":mode==="ferry"?"Ports & islands":"Routes to explore"}</h2>
      <div className="flex shrink-0 gap-2">
        {[ChevronLeft,ChevronRight].map((Icon,i)=><button key={i} type="button"
          className={styles.arrow+" gth-glass"} aria-label={(i?"Next ":"Previous ")+title}
          disabled={!edges[i]} onClick={()=>move(i?1:-1)}><Icon className="rtl:rotate-180" aria-hidden="true"/></button>)}
      </div>
    </div>
    <div ref={rail} className={styles.rail}>{cards.map(card=>tile(card))}</div>
    {mode!=="cars"&&mode!=="transfers"&&<p data-nosnippet="" className="text-xs text-[var(--text-soft)]">Eligible bookings may earn us a commission. <a className="underline" href="/affiliate-disclosure">Affiliate disclosure</a></p>}
  </section>;
}
