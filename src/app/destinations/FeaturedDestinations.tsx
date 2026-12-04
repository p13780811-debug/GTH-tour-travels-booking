import Link from "next/link";
import type {ReactNode} from "react";
import {ArrowDown,ArrowRight,Globe2,Search} from "lucide-react";
import Image from "next/image";
import {destinationDetailHref} from "@/lib/destinations/detail-link";
import GeoCityIntro from "@/components/destination/GeoCityIntro";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import {destinations as curatedDestinations} from "@/data/destinations";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {destinationGeography} from "@/lib/destinations/geography";
import {resolveLocationPhoto} from "@/lib/media/locationMedia";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";

// Explicit editorial order, not an availability or popularity claim. No
// catalogue queries or remote image lookups are needed to display these cards.
const preferred=["london","tokyo","new-york","paris","dubai","singapore","mumbai","bali","maldives","kolkata","goa"] as const;

export function reviewedFeaturedDestinations() {
 const session=createMediaResolverSession();
 return preferred.flatMap(slug=>{
  const item=curatedDestinations.find(entry=>entry.slug===slug);
  if(!item)return [];
  const geography=destinationGeography(item.slug);
  const countryCode=destinationCountryCode(geography.country);
  if(!countryCode)return [];
  const photo=resolveLocationPhoto(session,"featured:"+slug,{city:item.name,country:countryCode});
  if(!photo?.credit)return []; // a featured tile needs an actual reviewed image
  return [{slug,title:item.name,description:item.description,image:photo.url,alt:photo.alt,credit:photo.credit,countryCode,...geography}];
 });
}

export default function FeaturedDestinations({language,geoIntro=false,navigation}:{language?:string;geoIntro?:boolean;navigation?:ReactNode}={}) {
 const cards=reviewedFeaturedDestinations();
 return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
  {geoIntro&&<GeoCityIntro language={language}/>}
  <section className="border-b border-[var(--border)] bg-[var(--bg-soft)]" data-travel-hero="true">
   <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-soft)]"><Globe2 size={16} aria-hidden="true"/> GTH PRO · Global Travel Explorer</p>
    <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Featured Destinations</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">Start with popular places around the world and location-checked photographs, or search the full worldwide directory for any city.</p>
    <form role="search" aria-label="Search the worldwide destination catalog" action="/destinations/search" method="get" className="mt-5 flex max-w-xl flex-wrap gap-2">
     <label className="min-w-0 flex-1">
      <span className="sr-only">Search worldwide destinations</span>
      <input className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm" name="search" type="search" required maxLength={70} placeholder="Search a city or country"/>
     </label>
     <button className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold" type="submit"><Search size={16} aria-hidden="true"/> Search</button>
    </form>
    <nav className="mt-4 flex flex-wrap items-center gap-4 text-sm" aria-label="Destination browse modes">
     <a className="inline-flex min-h-11 items-center gap-2 underline" href="#discover">Explore featured places <ArrowDown size={15} aria-hidden="true"/></a>
     <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 font-semibold" href="/destinations?sort=name#discover" prefetch={false}>Browse all cities A–Z <ArrowRight size={15} aria-hidden="true"/></Link>
    </nav>
   </div>
  </section>
  <section id="discover" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-7 sm:px-6 sm:py-9" aria-label="Featured destination guides">
   <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {cards.map(destination=><article key={destination.slug} className="gth-glass flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
     <Link href={destinationDetailHref(destination)} className="group flex min-w-0 flex-1 flex-col">
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[var(--bg-soft)]">
       <Image src={destination.image} alt={destination.alt} fill loading="lazy" unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-105"/>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
       <p className="text-xs font-semibold text-[var(--text-soft)]">{destination.country}</p>
       <h2 className="text-lg font-bold">{destination.title}</h2>
       <p className="mb-2 text-sm leading-6 text-[var(--text-soft)]">{destination.description}</p>
       <p className="mt-auto inline-flex items-center gap-2 text-sm font-semibold">Explore the destination <ArrowRight size={15} aria-hidden="true"/></p>
      </div>
     </Link>
     <p className="px-4 pb-4 text-[10px] leading-4 text-[var(--text-soft)]">
      Photo: <a className="underline" href={destination.credit.sourcePage} target="_blank" rel="noopener noreferrer nofollow">{destination.credit.author}</a>{" · "}
      <a className="underline" href={destination.credit.licenseUrl} target="_blank" rel="noopener noreferrer nofollow">{destination.credit.license}</a>{" · "}{destination.credit.modifications}
     </p>
    </article>)}
   </div>
  </section>
  {navigation??<TravelSectionNav/>}
 </main>;
}
