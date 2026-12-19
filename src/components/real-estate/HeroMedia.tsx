"use client"

import {PROPERTY_HERO_SCENES} from "@/lib/media/mediaRegistry";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {approvedPropertyHeroPhotos} from "@/lib/media/locationMedia";
import Image from "next/image"
import PortalCarousel from "./PortalCarousel"

type MediaProps={mediaUrls?:Readonly<Record<string,string|null>>};

export function HeroPhotoCredits({mediaUrls}:MediaProps) {
  const credits=PROPERTY_HERO_SCENES.flatMap(scene=>{
    if(!scene.locality||(mediaUrls&&!mediaUrls[scene.id]))return [];
    const credit=approvedPropertyHeroPhotos.find(photo=>photo.path===scene.src);
    return credit?[credit]:[];
  });
  if(!credits.length)return null;
  return <details className="mb-3 px-1 text-xs text-[var(--text-muted)]">
    <summary className="w-fit cursor-pointer">Area photo credits</summary>
    <p className="mt-2">Area photography, not photos of listed projects.</p>
    <ul className="mt-1 space-y-1">{credits.map(credit=><li key={credit.path}>
      <a href={credit.sourcePage} className="underline">{credit.subject}</a>{" by "}{credit.author}{" · "}
      <a href={credit.licenseUrl} className="underline">{credit.license}</a>. {credit.modifications}
    </li>)}</ul>
  </details>;
}

export default function HeroMedia({mediaUrls}:MediaProps={}){
  const session=createMediaResolverSession();
  const scenes=PROPERTY_HERO_SCENES.flatMap(scene=>{
    const src=mediaUrls?mediaUrls[scene.id]:session.claimExisting("estate:hero:"+scene.id,[scene.src]);
    if(!src || (scene.locality&&!approvedPropertyHeroPhotos.some(photo=>photo.path===src)))return [];
    return [{...scene,src}];
  });
  if(!scenes.length)return <div className="gth-glass mt-3 min-h-40 rounded-2xl p-5 text-sm text-[var(--text-soft)]">Property research · Editorial photograph unavailable</div>;
  return <div id="property-hero-media" className="relative mt-3">
    <PortalCarousel label="Property area photos" showControls={false} slides={scenes.map((scene,index)=>({
      ...scene,
      content:<div className="relative h-44 sm:h-56 lg:h-64">
        <Image src={scene.src} alt="" fill unoptimized={scene.locality} sizes="(max-width: 768px) 100vw, 1200px" className="object-cover" priority={index===0}/>
        <span className="gth-glass !absolute bottom-11 left-3 max-w-[calc(100%-1.5rem)] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)]">
          {scene.locality ? scene.label : "Illustrative visual"}
        </span>
      </div>
    }))}/>
  </div>
}
