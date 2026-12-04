import type {LicensedPhoto} from "@/lib/media/mediaRegistry";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {destinationVisual,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import DestinationDirectoryVisual from "./DestinationDirectoryVisual";
import Link from "next/link";
import DiscoveryPhotoCredit from "@/components/travel/DiscoveryPhotoCredit";
import {ArrowRight,Globe2,MapPin} from "lucide-react";
import {destinationDetailHref} from "@/lib/destinations/detail-link";

export type DestinationCardInfo={
 slug:string;title:string;image:string;description:string;resolvedVisual?:string|null;visualCredit?:LicensedPhoto;
 location:string;country:string|null;region:string|null;countryCode?:string|null;storedCountry?:string|null;
};
/** Rails retain fixed geometry; the featured grid uses full-width cards. */
export default function DestinationCard({destination,layout="rail"}: {destination:DestinationCardInfo;layout?:"rail"|"grid"}){
 const visual=destination.resolvedVisual===undefined?destinationVisual(destination.slug,destinationCountryCode(destination.country,destination.countryCode),destination.image):destination.resolvedVisual;
 return <div className={layout==="grid"?"flex min-w-0 flex-col":"w-60 shrink-0 snap-start"}><Link href={destinationDetailHref(destination)}
   className={"group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)] "+(layout==="grid"?"min-w-0 flex-1":"h-72 w-60 shrink-0 snap-start")}>
   {visual&&<div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[var(--bg-soft)]">
    <DestinationDirectoryVisual visual={visual} identity={destination.slug+"|"+(destination.countryCode||destination.country||"")} title={destination.title} sizes={layout==="grid"?"(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw":"240px"} className="object-cover transition-transform duration-500 group-hover:scale-105"/>
    {visual&&isIllustrativeVisual(visual)&&<span className="absolute bottom-2 left-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Illustrative visual</span>}
   </div>}
   <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
    <h3 className="line-clamp-1 text-base font-semibold">{destination.title}</h3>
    <p className="line-clamp-1 flex items-center gap-1 text-xs text-[var(--text-soft)]">
      <MapPin size={14} aria-hidden="true"/>{destination.country||"Country information unavailable"}
    </p>
    <p className="line-clamp-2 text-xs leading-5 text-[var(--text-soft)]">{destination.description}</p>
    <p className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--text)]">
      <Globe2 size={14} aria-hidden="true"/> Explore ecosystem <ArrowRight size={14} aria-hidden="true"/>
    </p>
   </div>
 </Link>{destination.visualCredit&&<p className="px-2 pt-1"><DiscoveryPhotoCredit photo={destination.visualCredit}/></p>}</div>;
}
