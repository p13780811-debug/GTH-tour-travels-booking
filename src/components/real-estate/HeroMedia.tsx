"use client"
import {PROPERTY_HERO_SCENES} from "@/lib/media/mediaRegistry";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import Image from "next/image"
import PortalCarousel from "./PortalCarousel"
export default function HeroMedia({mediaUrls}:{mediaUrls?:Readonly<Record<string,string|null>>}={}){
  const session=createMediaResolverSession();
  const scenes=PROPERTY_HERO_SCENES.flatMap(scene=>{const src=mediaUrls?mediaUrls[scene.id]:session.claimExisting("estate:hero:"+scene.id,[scene.src]);return src?[{...scene,src}]:[]});
  if(!scenes.length)return <div className="gth-glass mt-3 min-h-40 rounded-2xl p-5 text-sm text-[var(--text-soft)]">Property research · Editorial photograph unavailable</div>;
  return <div id="property-hero-media" className="relative mt-3">
    <PortalCarousel label="Property inspiration" showControls={false} slides={scenes.map((scene,index)=>({...scene,content:<div className="relative h-40 sm:h-52 lg:h-64"><Image src={scene.src} alt="" fill sizes="(max-width: 768px) 100vw, 1200px" className="object-cover" priority={index===0}/></div>}))}/>
    <p className="sr-only">Brand imagery · Not listed properties</p>
    <span className="absolute bottom-2 left-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span>
  </div>
}
