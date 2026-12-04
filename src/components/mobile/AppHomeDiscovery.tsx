"use client";
import {useMemo} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight,ArrowUpRight,MapPin} from "lucide-react";
import {areaDiscoveryPlaces,localVenue,type AppPlace} from "@/lib/mobile/app-area";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {APP_HOME_PHOTO,claimAppCityPhoto,appPhotoSelection} from "@/lib/media/appMedia";
import {resolveLocationPhoto} from "@/lib/media/locationMedia";
import MediaCredits from "@/components/media/MediaCredits";
import {AppAreaTrigger,AppMissionTrigger,AppPlaceLink,useAppExperience} from "./AppExperienceProvider";
import AppText from "./AppText";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";

/** The shared media session prevents a derivative, crop or renamed file from
 * becoming a second photograph. A city view is explicitly distinct from a venue. */
export default function AppHomeDiscovery({places:sourcePlaces}:{places?:readonly AppPlace[]}){
 const experience=useAppExperience(),area=experience?.area||{country:"",city:"",source:"unknown" as const};
 const places=sourcePlaces??areaDiscoveryPlaces(area).slice(0,3),venue=localVenue(area);
 const country=experience?.countries.find(item=>item.code===area.country)?.name||area.country;
 const media=useMemo(()=>{
  const session=createMediaResolverSession([APP_HOME_PHOTO]);
  const exact=venue?resolveLocationPhoto(session,"local-venue",{city:area.city,country:area.country,venue:venue.slug}):null;
  const cityView=!venue&&!exact&&places.length>1?claimAppCityPhoto(session,"local-city",area.city,area.country):null;
  const cards=places.filter(item=>!cityView||item.country!==area.country||item.name!==area.city).map(item=>({...item,image:claimAppCityPhoto(session,"city:"+item.country+":"+item.name,item.name,item.country)}));
  return {feature:exact?.url||cityView,exact,cards};
 },[area.city,area.country,places,venue]);
 return <section data-marketplace-destinations="true" aria-label="Featured destinations" className="gth-app-section mx-auto w-full max-w-6xl py-2">
  <div className="mb-2 flex min-h-11 items-center justify-between gap-2"><h2 className="min-w-0 break-words text-xl! font-semibold! leading-tight!">{area.city?"Around "+area.city:country?"Explore "+country:<AppText id="trending"/>}</h2><Link href={"/app/destinations"+(area.country?"?"+new URLSearchParams({country:area.country}):"")} prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold"><AppText id="viewAll"/><ArrowRight size={14} aria-hidden="true"/></Link></div>
  {area.city?<AppMissionTrigger purpose={venue?"matchday":"stay"} className="group relative flex h-52 w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-left focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
   {media.feature?<Image src={media.feature} alt={media.exact?.alt||area.city+" city view"} fill unoptimized sizes="(max-width:768px) 100vw,1152px" className="object-cover"/>:<MapPin size={32} className="mb-12 text-[var(--text-soft)]" aria-hidden="true"/>}
   <span className="absolute inset-x-2 bottom-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]/95 px-3 py-2 text-[var(--text)] backdrop-blur-md"><span className="block text-xs text-[var(--text-soft)]">{venue?"Plan your visit · "+venue.name:"Your city · Connected planning"}</span><strong className="mt-1 block text-base font-semibold">{venue?.name||area.city}<ArrowUpRight size={16} className="float-right" aria-hidden="true"/></strong></span>
  </AppMissionTrigger>:<div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><p className="text-sm font-semibold">{country?"Start with your city in "+country:"Start closer to you"}</p><p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">{country?"Country context is available; choose your city for local stays, venues and experiences.":"Choose your area to see local services first. Global city ideas are available below."}</p><AppAreaTrigger className={APP_QUIET_PILL+" mt-3 inline-flex min-h-11 items-center gap-2 px-3 text-xs font-semibold"}/></div>}
  <p className="mb-2 mt-3 inline-flex items-center gap-1 text-xs text-[var(--text-soft)]"><MapPin size={11} aria-hidden="true"/>{area.country?"Your area and country first · Global ideas follow":"Global inspiration · Set an area for local results"}</p>
  <div className="gth-app-destination-rail flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{media.cards.map(item=><AppPlaceLink key={item.country+item.name} place={item} className={(media.cards.length===1?"basis-full! ":"")+"gth-app-destination-card group relative flex h-52 min-w-0 shrink-0 basis-[78%] sm:basis-[calc((100%_-_0.75rem)/2)] snap-start items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--gold)] focus-visible:outline-offset-[-3px] md:basis-[calc((100%_-_1.5rem)/3)]"}>
   {item.image?<Image src={item.image} alt={item.name+" city view"} fill unoptimized sizes="(max-width:639px) 78vw,(max-width:767px) 50vw,384px" className="object-cover transition-transform duration-150 group-hover:scale-[1.04] motion-reduce:transform-none"/>:<MapPin size={28} className="mb-12 text-[var(--text-soft)]" aria-hidden="true"/>}
   <span data-app-destination-caption className="gth-glass absolute! inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl! border! border-[var(--border)]! bg-[var(--bg)]/95! bg-none! px-3 py-2 shadow-none! before:hidden"><span className="min-w-0"><strong className="line-clamp-2 break-words text-base font-semibold text-[var(--text)]">{item.name}</strong><small className="mt-0.5 block whitespace-nowrap text-xs text-[var(--text-soft)]">{item.country===area.country?(item.name===area.city?"Your city":"Your country"):item.country+" · Global idea"}</small></span><ArrowUpRight size={16} className="shrink-0 text-[var(--text)]" aria-hidden="true"/></span>
  </AppPlaceLink>)}</div>
  <MediaCredits selections={[media.exact,appPhotoSelection(media.feature),...media.cards.map(item=>appPhotoSelection(item.image))]}/>
  <Link href="/app/destinations?country=" prefetch={false} className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline">Explore worldwide<ArrowUpRight size={13} aria-hidden="true"/></Link>
 </section>;
}
