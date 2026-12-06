import PhotoCredits from "@/components/media/PhotoCredits";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {claimDestinationPhoto,destinationPhotoPath,withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {mappedCityLabel} from "@/lib/travel/mappedCities";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Hotel, Plane } from "lucide-react";
import { blogs } from "@/data/blogs";
import {discoveryRows} from "@/lib/travel/guideCatalog";
import {publishedMedia} from "@/lib/travel/guideMedia";
import GuideDiscoveryRails from "@/components/travel/GuideDiscoveryRails";
import {cachedSourceProgress,cachedHomepageCities,withDiscoveryDeadline} from "@/lib/travel/cachedDiscovery";
import MappedCityDiscovery from "@/components/travel/MappedCityDiscovery";

export const metadata: Metadata = {
  alternates: { canonical: "/guides" },
  title: "Travel Planning Guides | GTH PRO",
  description: "Travel-planning resources covering flights, accommodation, activities, booking security and destination research.",
};

const featuredCities = [
  {city:"Brisbane",slug:"brisbane-au",country:"Australia",countryCode:"AU"},
  {city:"London",slug:"london-gb",country:"United Kingdom",countryCode:"GB"},
  {city:"Barcelona",slug:"barcelona-es",country:"Spain",countryCode:"ES"},
  {city:"Segovia",slug:"segovia-es",country:"Spain",countryCode:"ES"},
] as const;

export const dynamic="force-dynamic";
export default async function GuidesPage() {
  const [media,progress,cities]=await Promise.all([
    withDiscoveryDeadline(publishedMedia(discoveryRows.flatMap(r=>[...r.slugs]))).catch(()=>new Map()),
    withDiscoveryDeadline(cachedSourceProgress()).catch(()=>null),
    withDiscoveryDeadline(cachedHomepageCities()).catch(()=>null),
  ]);
  const mediaSession=withDestinationPhotoOriginals(createMediaResolverSession());
  const featured=featuredCities.map(place=>({place,photo:claimDestinationPhoto(mediaSession,"guide-featured:"+place.slug,place)}));
  const mapped=(cities?.items??[]).filter(item=>!featuredCities.some(place=>place.countryCode===item.country_code &&
    place.city.toLocaleLowerCase("en")===mappedCityLabel(item.city).toLocaleLowerCase("en")));
  const blogPhotos=blogs.map((item,index)=>mediaSession.claimExisting("guide-blog:"+index,[item.image]));
  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-24" data-travel-hero="true">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-soft)]">GTH PRO • Travel resource hub</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight md:text-6xl">Plan better with practical travel guides</h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--text-soft)]">
          Understand your booking choices before committing to flights, hotels or experiences.
          These resources contain general checklists—not live prices, guaranteed discounts or official entry advice.
        </p>
        <nav aria-label="Related travel modules" className="mt-7 flex flex-wrap gap-3 text-sm">
          <Link href="/flights" className="gth-glass inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3"><Plane size={17} /> Flights</Link>
          <Link href="/hotels" className="gth-glass inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3"><Hotel size={17} /> Hotels</Link>
          <Link href="/tours" className="gth-glass inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3"><Compass size={17} /> Tours & Activities</Link>
          <Link href="/destinations" className="gth-glass inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3"><Compass size={17} /> Destinations</Link>
        </nav>
      </section>
      <TravelSectionNav />
      <GuideDiscoveryRails media={media} countries={progress?.countries??[]} mediaSession={mediaSession}/>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-labelledby="featured-photo-cities">
        <h2 id="featured-photo-cities" className="text-2xl font-bold">Explore four cities</h2>
        <p className="mt-2 text-sm text-[var(--text-soft)]">Browse source-backed destination directories. Photos depict the places identified in their captions.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map(({place,photo})=>!photo?<Link key={place.slug}
            href={"/destinations/"+place.slug+"?"+new URLSearchParams({country:place.country})}
            className="self-start border-b border-[var(--border)] px-1 py-3 text-sm font-semibold underline">
            {place.city}, {place.country} · Open destination directory
          </Link>:<article key={place.slug} data-photo-source={photo.sourcePage} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
            {photo&&<Image src={destinationPhotoPath(photo)} width={photo.width} height={photo.height} unoptimized
              alt={photo.subject} sizes="(max-width: 640px) 100vw, 25vw" className="aspect-video w-full object-cover" loading="lazy"/>}
            <div className="p-4">
              <h3 className="text-lg font-bold">{place.city}</h3>
              <p className="mt-1 text-sm text-[var(--text-soft)]">{place.country}</p>
              <Link href={"/destinations/"+place.slug+"?"+new URLSearchParams({country:place.country})} className="mt-3 inline-flex min-h-11 items-center underline">Open destination directory</Link>
            </div>
          </article>)}
        </div>
        <PhotoCredits photos={featured.map(({photo})=>photo)}/>
      </section>
      <MappedCityDiscovery cities={mapped} title="Find more cities with real mapped places" mediaSession={mediaSession}/>
      <section className="mx-auto max-w-7xl px-4 pb-16 md:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-3 text-2xl font-bold"><BookOpen size={23} /> Essential checklists</h2>
            <p className="mt-2 text-sm text-[var(--text-soft)]">{blogs.length} complete editorial guides covering real travel decisions.</p>
          </div>
          <Link href="/blog" className="shrink-0 text-sm underline">All topics</Link>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {blogs.map((item,index) => !blogPhotos[index] ? <Link key={item.slug} href={`/blog/${item.slug}`} className="self-start border-b border-[var(--border)] px-1 py-3 text-sm font-semibold underline">{item.title} · Read guide</Link> : (
            <Link key={item.slug} href={`/blog/${item.slug}`}
              className="gth-glass group min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] transition-shadow hover:shadow-lg">
              {blogPhotos[index]&&<div className="relative aspect-[16/9]">
                <Image src={blogPhotos[index]!} alt={item.title} fill sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
              </div>}
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--text-soft)]">{item.category}</p>
                <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--text-soft)]">{item.description}</p>
                <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
                  Read guide <ArrowRight size={16} />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
