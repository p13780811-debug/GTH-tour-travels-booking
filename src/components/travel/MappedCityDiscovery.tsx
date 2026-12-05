import Link from "next/link";
import Image from "next/image";
import {createMediaResolverSession,type MediaResolverSession} from "@/lib/media/mediaFactory";
import {claimDestinationPhoto,destinationPhotoPath,withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {ArrowRight,Compass,Hotel,MapPin} from "lucide-react";
import TourCarousel from "@/components/tours/TourCarousel";
import {mappedCityLink,mappedCityLabel,type MappedCity} from "@/lib/travel/mappedCities";

export default function MappedCityDiscovery({cities,title="More source-mapped cities",mediaSession=withDestinationPhotoOriginals(createMediaResolverSession())}:{
 cities:readonly MappedCity[];title?:string;mediaSession?:MediaResolverSession
}){
 if(!cities.length)return null;
 // Interleave only source-backed country groups so lower-volume countries
 // are visible before long runs of high-volume city tags.
 const groups=new Map<string,MappedCity[]>();
 for(const city of cities){
  const rows=groups.get(city.country_code)??[];
  rows.push(city);
  groups.set(city.country_code,rows);
 }
 const maxDepth=Math.max(...Array.from(groups.values(),rows=>rows.length));
 const diverseCities:MappedCity[]=[];
 for(let depth=0;depth<maxDepth;depth++){
  for(const rows of groups.values()){
   if(rows[depth])diverseCities.push(rows[depth]);
  }
 }
 return <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-label="Real city-tagged attractions discovery">
  <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
   <div>
    <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-soft)]">These places come from actual ODbL OpenStreetMap city tags, not generated city listings. Counts refer to community-mapped records, not bookable tickets or independently verified attractions.</p>
   </div>
   <Link href="/attractions/cities" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">
    Browse all mapped cities <ArrowRight size={16}/>
   </Link>
  </div>
  <TourCarousel label="Source-backed cities horizontal discovery">
   {diverseCities.map(item=>{const city=mappedCityLabel(item.city);const photo=claimDestinationPhoto(mediaSession,"mapped:"+item.country_code+":"+item.city,{countryCode:item.country_code,city});return <article key={item.country_code+":"+item.city}
    className="flex w-[220px] shrink-0 snap-start flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:w-[250px]">
    {photo&&<div className="mb-3 overflow-hidden rounded-xl"><Image src={destinationPhotoPath(photo)} width={photo.width} height={photo.height} alt={photo.subject} sizes="250px" className="aspect-[16/9] w-full object-cover" loading="lazy"/></div>}
    <p className="inline-flex items-center gap-2 text-xs text-[var(--text-soft)]"><MapPin size={14}/>{item.country_name}</p>
    <h3 className="mt-3 line-clamp-2 text-lg font-bold">{mappedCityLabel(item.city)}</h3>
    <p className="mt-2 text-xs text-[var(--text-soft)]">{item.records.toLocaleString("en-IN")} public mapped records</p>
    <div className="mt-auto grid gap-2 pt-5 text-xs">
     <Link href={mappedCityLink(item.country_code,item.city)} className="gth-btn-gold inline-flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 font-semibold">
      <span className="inline-flex items-center gap-2"><Compass size={14}/> Explore mapped places</span><ArrowRight size={14}/>
     </Link>
     <div className="flex items-center justify-between gap-2">
      <Link href={"/tours?city="+encodeURIComponent(item.city)} className="underline">Search tours</Link>
      <Link href={"/hotels?view=booking&city="+encodeURIComponent(item.city)} className="inline-flex items-center gap-1 underline"><Hotel size={13}/> Hotels</Link>
     </div>
    </div>
    {photo&&<p className="mt-3 text-[10px] text-[var(--text-soft)]">Photo: <a href={photo.sourcePage} target="_blank" rel="noopener noreferrer nofollow" className="underline">{photo.author}</a>{" · "}<a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">{photo.license}</a>{" · "}{photo.modifications}</p>}
   </article>})}
  </TourCarousel>
 </section>;
}
