"use client";
import {MARKETPLACE_HERO_SLIDES,isIllustrativeVisual} from "@/lib/destinations/visual-media";


import Image from "next/image";
import Link from "next/link";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";

const subscribeToHydration=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;

const slides=MARKETPLACE_HERO_SLIDES;
const gatewaySlides = [
 {name:"Travel",href:"/travel",image:"/images/app/maldives.webp"},
 {name:"Hotels",href:"/hotels",image:"/images/luxury/hotels.webp"},
 {name:"Flights",href:"/flights",image:"/images/luxury/flights.webp"},
 {name:"Tours",href:"/tours",image:"/images/app/tours.webp"},
 {name:"Packages",href:"/travel/packages",image:"/images/luxury/packages.webp"},
 {name:"Sports & events",href:"/tickets",image:"/images/luxury/tickets.webp"},
 {name:"Real estate",href:"/real-estate",image:"/images/app/property.webp"},
 {name:"Tenders",href:"/tender",image:"/images/app/tenders.webp"},
 {name:"Transport",href:"/transport",image:"/images/luxury/transport.webp"},
 {name:"Destinations",href:"/destinations",image:"/images/luxury/hero.webp"},
] as const;
const appJourneys = [
  { name: "Maldives", href: "/maldives-elite-escape", image: "/images/app/maldives.webp" },
  { name: "Seoul", href: "/app/destinations/seoul", image: "/images/app/seoul.webp" },
  { name: "Cape Town", href: "/app/destinations/cape-town", image: "/images/cities/cape-town.jpg" },
] as const;


/** Mega Aggregator mobile-only media carousel.
 * Photo backgrounds have no handmade CSS, filters or gradient overlays.
 * The fixed heading is intentionally retained outside the images for legibility.
 */
export default function EcosystemHeroCarousel({embedded=false,gateway=false}:{embedded?:boolean;gateway?:boolean}={}){
  const items = gateway ? gatewaySlides : embedded ? appJourneys : slides;
  // Do not accept a gateway control click before the client can handle it.
  const hydrated=useSyncExternalStore(subscribeToHydration,clientReady,serverReady);
  const [active,setActive]=useState(0);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [manualPause,setManualPause]=useState(false);
  const touchStart=useRef<{x:number;y:number}|null>(null);

  useEffect(()=>{
    if(hovered||focused||manualPause||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const timer=window.setInterval(()=>setActive(index=>(index+1)%items.length),5500);
    return ()=>window.clearInterval(timer);
  },[hovered,focused,manualPause,active,items.length]);

  function swipe(end:{x:number;y:number}|null){
    const start=touchStart.current;
    touchStart.current=null;
    if(!start||!end)return;
    const dx=end.x-start.x,dy=end.y-start.y;
    // A vertical gesture must remain browser-owned scrolling, not a slide change.
    if(Math.abs(dx)<45||Math.abs(dx)<=Math.abs(dy)*1.25)return;
    setActive(index=>(index+(dx<0?1:items.length-1))%items.length);
  }

  return (
    <section aria-labelledby={embedded?undefined:"ecosystem-mobile-hero-title"} aria-label={embedded?"Featured GTH PRO journeys":undefined} className={"mx-auto w-full max-w-7xl px-3 pt-3 sm:px-6 "+(embedded||gateway?"":"xl:hidden")}>
      {!embedded&&<div className="mb-3">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--gold)]">GTH PRO · Global Ecosystem</p>
        <h1 id="ecosystem-mobile-hero-title" className="mt-2 max-w-2xl text-2xl font-bold leading-tight text-[var(--text)] sm:text-3xl">
          Your world. One connected gateway.
        </h1>
      </div>}
      {gateway&&<div className="mb-4 flex flex-wrap gap-2"><a href="#ecosystem-search" className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4">Explore services</a><Link href="/ai-trip" prefetch={false} className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">AI Trip Planner</Link><Link href="/contact" prefetch={false} className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">Enterprise access</Link></div>}
      <div data-gateway-hero={gateway?"true":undefined} data-app-hero-image={embedded?"true":undefined} className={"relative w-full touch-auto overflow-hidden rounded-2xl border border-[var(--border)] "+(embedded?"aspect-[16/9] max-h-[320px] sm:aspect-[21/9]":"aspect-[2/1] sm:aspect-[21/9]")}
        onPointerEnter={event=>{if(event.pointerType==="mouse"&&window.matchMedia("(hover: hover)").matches)setHovered(true);}} onPointerLeave={()=>setHovered(false)}
        onFocusCapture={()=>setFocused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}}
        onTouchStart={event=>{const p=event.touches[0];touchStart.current=p?{x:p.clientX,y:p.clientY}:null;}}
        onTouchEnd={event=>{const p=event.changedTouches[0];swipe(p?{x:p.clientX,y:p.clientY}:null);}}
        onTouchCancel={()=>{touchStart.current=null;}}>
        {items.map((slide,index)=>(
          <div key={slide.name} data-hero-slide={slide.name} aria-hidden={active!==index}
            className={"absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none "+(active===index?"opacity-100":"opacity-0")}>
            {(gateway?index===active:(index===active||index===(active+1)%items.length||index===(active+items.length-1)%items.length))&&<Image src={slide.image} alt="" fill
              priority={index===0} loading={gateway&&index!==0?"eager":undefined} unoptimized={slide.image.endsWith(".webp")} sizes={gateway?"(max-width:640px) 100vw, 1200px":embedded?"(max-width:640px) 100vw, 1200px":"(max-width:640px) 100vw, (max-width:1280px) 90vw, 1px"}
              className="object-cover object-center" />}
          </div>
        ))}
        <div className="absolute inset-x-2 top-2 z-10 flex items-start justify-between gap-2"><Link data-hero-module-link="true" href={items[active].href} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-semibold text-[var(--text)]">Open {items[active].name} hub <span aria-hidden="true">↗</span></Link><button type="button" aria-label={manualPause?"Resume automatic hero":"Pause automatic hero"} aria-pressed={manualPause} disabled={gateway&&!hydrated} onClick={()=>setManualPause(v=>!v)} className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--text)]">{manualPause?"Play":"Pause"}</button></div>
        {(gateway||isIllustrativeVisual(items[active].image))&&<span className="absolute top-14 right-2 z-10 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span>}
        <div role="group" aria-label="Select ecosystem hero image"
          className={"absolute left-1/2 z-10 flex max-w-full -translate-x-1/2 items-center gap-0 "+(embedded?"bottom-10":"bottom-14")}>
          {items.map((slide,index)=>(
            <button type="button" key={slide.name} aria-label={"Show "+slide.name+" image"}
              aria-pressed={active===index} disabled={gateway&&!hydrated} onClick={()=>setActive(index)}
              className="flex h-9 w-6 sm:w-9 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
              <span className={"h-2.5 w-2.5 rounded-full border border-[var(--border)] "+(active===index?"bg-[var(--gold)]":"bg-[var(--card)]")} aria-hidden="true"/>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
