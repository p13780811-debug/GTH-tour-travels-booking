import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {destinationVisual,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import DestinationDirectoryVisual from "./DestinationDirectoryVisual";
import type {DestinationPhoto} from "@/lib/media/destinationPhotoPool";
import Link from "next/link";
import {ArrowRight,Globe2,MapPin} from "lucide-react";
import {destinationDetailHref} from "@/lib/destinations/detail-link";

export type DestinationCardInfo={
 slug:string;title:string;image:string;description:string;resolvedVisual?:string|null;resolvedPhoto?:DestinationPhoto|null;
 location:string;country:string|null;region:string|null;countryCode?:string|null;storedCountry?:string|null;
};
/** Compact linked text when no verified visual; photo credits stay outside the main link. */
export default function DestinationCard({destination}: {destination:DestinationCardInfo}){
 const visual=destination.resolvedVisual===undefined?destinationVisual(destination.slug,destinationCountryCode(destination.country,destination.countryCode),destination.image):destination.resolvedVisual;
 const minimumHeight=visual?"min-h-72":"min-h-0";
 // Keep the existing fixed photo card when there are no credits to fit.
 const frame=visual&&!destination.resolvedPhoto?"h-72 w-60 shrink-0 snap-start":`w-60 shrink-0 snap-start ${minimumHeight}${visual?"":" self-start"}`;
 return <article className={"group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-sm transition hover:-translate-y-1 hover:shadow-lg "+frame}>
   <Link href={destinationDetailHref(destination)} className="flex flex-1 flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gold)]">
   {visual&&<div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[var(--bg-soft)]">
    <DestinationDirectoryVisual visual={visual} identity={destination.slug+"|"+(destination.countryCode||destination.country||"")} title={destination.title} alt={destination.resolvedPhoto?.subject} sizes="240px" className="object-cover transition-transform duration-500 group-hover:scale-105"/>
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
   </Link>
   {visual&&destination.resolvedPhoto&&<p className="px-4 pb-3 text-[10px] leading-4 text-[var(--text-soft)]">
    Photo: <a href={destination.resolvedPhoto.sourcePage} target="_blank" rel="noopener noreferrer nofollow" className="underline">{destination.resolvedPhoto.author}</a>{" · "}
    <a href={destination.resolvedPhoto.licenseUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">{destination.resolvedPhoto.license}</a>{" · "}{destination.resolvedPhoto.modifications}
   </p>}
 </article>;
}
