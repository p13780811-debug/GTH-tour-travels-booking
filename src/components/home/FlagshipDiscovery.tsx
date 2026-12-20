import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import PhotoCredits, {type PhotoCredit} from "@/components/media/PhotoCredits";
import Image from "next/image";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {resolveHomepageDiscoveryPhoto,type HomepageDiscoveryCard} from "./homepageDiscoveryMedia";
import styles from "./FlagshipHome.module.css";
import {approvedLocationPhotos,resolveLocationPhoto} from "@/lib/media/locationMedia";
import sections from "./homepage-visual-library.json";
import {Fragment} from "react";
import DiscoveryRail from "./DiscoveryRail";
import {DestinationActions} from "./ArrivalPlan";
import HomepageRailArrows from "./HomepageRailArrows";
import {withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {tripDestinationHotelHref} from "@/lib/travel/trip-direct-affiliate";
import {trackedHotelCityHref} from "@/lib/travel/klook-hotel-search";

const picks = [
  { city: "Dubai", country: "AE", label: "Hotels", title: "Stay in Dubai", href: "/hotels?city=Dubai&country=AE" },
  { city: "Mumbai", country: "IN", label: "Property records", title: "Mumbai City", href: "/real-estate/registry?district=Mumbai%20City" },
  { city: "Mumbai", country: "IN", venue: "wankhede-stadium", label: "Match day", title: "Wankhede Stadium", href: "/stadiums/wankhede-stadium#match-day-plan" },
  { city: "Kolkata", country: "IN", label: "Tenders", title: "Search Kolkata notices", href: "/tender?q=Kolkata" },
  { city: "Bangkok", country: "TH", label: "Tours", title: "Explore Bangkok", href: "/tours?city=Bangkok" },
  { city: "Tokyo", country: "JP", label: "Hotels", title: "Stay in Tokyo", href: "/hotels?city=Tokyo&country=JP" },
  { city: "London", country: "GB", label: "City guide", title: "Discover London", href: "/destinations/london?country=United%20Kingdom" },
  { city: "Singapore", country: "SG", label: "Airport guide", title: "Singapore Changi", href: "/travel/airports/sin" },
];

/** A single homepage-wide image session; the permanent catalog refers only to local reviewed assets. */
export default function FlagshipDiscovery({reserved}:{reserved:string[]}){
  const media=withDestinationPhotoOriginals(createMediaResolverSession(reserved));
  const credits:PhotoCredit[]=approvedLocationPhotos.filter(photo=>reserved.includes(photo.path));
  const originalPicks = picks.flatMap(pick => {
    const photo = resolveLocationPhoto(media, "featured:"+pick.href, pick);
    if (!photo) return [];
    if (photo.credit) credits.push(photo.credit);
    return [<li key={pick.href} className="w-[78%] grow shrink-0 snap-start sm:w-[calc(50%_-_0.5rem)] lg:w-[calc(25%_-_0.75rem)]">
      <Link href={pick.href} prefetch={false} className={"gth-master-home "+styles.destinationTile+" "+styles.discoveryTile}>
        <Image src={photo.url} fill alt="" sizes="(max-width: 767px) 78vw, 25vw" loading="lazy" className="object-cover"/>
        <span className={styles.destinationLabel}><strong>{pick.title}</strong><small>{pick.label}</small></span>
      </Link>
    </li>];
  });
  return <div className="min-w-0 bg-[var(--bg)]">
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-8 px-4 py-7 sm:px-6 sm:py-9">
      <DiscoveryRail credits={null}>{originalPicks}</DiscoveryRail>
      {sections.filter(section=>section.id!=="offers"&&section.id!=="world").map(section=>{
        const cards=(section.cards as HomepageDiscoveryCard[]).flatMap(card=>{
          const photo=resolveHomepageDiscoveryPhoto(media,section.id+":"+card.title,card);
          if(!photo)return [];
          if(photo.credit)credits.push(photo.credit);
          return [{...card,photo}];
        });
        if(!cards.length)return null;
        const mosaic=section.layout==="mosaic",offers=section.layout==="offers";
        const destinationRail=["india","beach","mountains","island"].includes(section.id);
        return <Fragment key={section.id}><section aria-labelledby={"home-section-"+section.id} className="min-w-0">
          <header className="mb-4">
            <h2 id={"home-section-"+section.id} className="text-xl font-bold tracking-tight text-[var(--text)] sm:text-2xl">{section.title}</h2>
            <p className="mt-1 text-sm text-[var(--text-soft)]">{section.description}</p>
          </header>
          {!offers&&<HomepageRailArrows railId={"home-rail-"+section.id} label={section.title}/>}
          <ul id={"home-rail-"+section.id} className={cards.length===1?"grid min-w-0 grid-cols-1 [&>li]:w-full":mosaic?"flex min-w-0 snap-x gap-3 overflow-x-auto scrollbar-hide overflow-y-hidden overscroll-x-contain pb-2 md:grid md:grid-cols-6 md:overflow-visible":offers?"grid min-w-0 gap-3 sm:grid-cols-2":"flex min-w-0 snap-x gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-2"}>
            {cards.map((card,index)=><li key={card.href} className={mosaic?"w-[78%] shrink-0 snap-start md:w-auto "+(index<2?"md:col-span-3":"md:col-span-2"):offers?"min-w-0":"w-[68%] grow shrink-0 snap-start sm:w-[calc(50%_-_0.375rem)] lg:w-[calc(25%_-_0.5625rem)]"}>
              <a href={card.href} className={destinationRail?"gth-master-home group "+styles.destinationTile+" "+styles.discoveryTile+" "+styles.destinationCard:"group "+styles.glassCard+" flex min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] "+(offers?"flex-row-reverse items-stretch":"flex-col")}>
                <div className={destinationRail?styles.destinationPhoto:"relative isolate shrink-0 overflow-hidden "+(offers?"aspect-square w-[34%]":"aspect-[16/10] w-full md:aspect-[2/1]")}>
                  <Image src={card.photo.url} alt="" fill loading="lazy" sizes={offers?"(max-width: 640px) 34vw, 180px":"(max-width: 767px) 78vw, 50vw"} className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"/>
                </div>
                <div className={destinationRail?styles.destinationLabel:"flex min-w-0 flex-1 items-center justify-between gap-2 p-3"}>
                  <div className="min-w-0"><h3 className="text-base font-semibold leading-snug text-[var(--text)]">{card.title}</h3><p className="mt-1 text-xs leading-relaxed text-[var(--text-soft)]">{card.href.startsWith("#guide-")?"Open local guide":card.detail}</p></div>
                  <ArrowUpRight size={17} className="shrink-0 text-[var(--gold)]" aria-hidden="true"/>
                </div>
              </a>
              {destinationRail&&card.city&&card.country&&<>
                {card.href.startsWith("#guide-")&&<article tabIndex={-1} id={card.href.slice(1)} className="hidden target:block scroll-mt-24 p-3">
                  <h4>{card.city}, {card.country}</h4><p>{card.detail}</p>
                  <a href={"#home-section-"+section.id}>Back to destinations</a>
                </article>}
                <DestinationActions city={card.city} country={card.country}/>
              </>}
              {card.city&&card.country&&card.href.startsWith("/hotels?")&&<div className="mt-2 flex flex-wrap gap-3 text-xs underline">{[tripDestinationHotelHref(card.city.toLowerCase().replaceAll(" ","-"),card.country),trackedHotelCityHref(card.city,card.country)].filter((href):href is string=>Boolean(href)).map((href,i)=><a key={href} href={href} target="_blank" rel="noopener noreferrer sponsored">{i===0?"Compare stays":"More accommodation options"}</a>)}</div>}
            </li>)}
          </ul>
        </section></Fragment>;
      })}
      <PhotoCredits photos={credits}/>
      <PartnerSpotlight placement="featured" mediaSession={media}/>
    </div>
  </div>;
}
