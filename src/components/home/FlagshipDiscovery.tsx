import PhotoCredits, {type PhotoCredit} from "@/components/media/PhotoCredits";
import Image from "next/image";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {approvedLocationPhotos,resolveLocationPhoto} from "@/lib/media/locationMedia";
import {licensedPhotoPool,type MediaCategory} from "@/lib/media/mediaRegistry";
import {campaignActive,customerCampaigns,promotionDestination} from "@/lib/partners/spotlight";
import sections from "./homepage-visual-library.json";
import HomepageSupplierRails from "./HomepageSupplierRails";
import {Fragment} from "react";
import DiscoveryRail from "./DiscoveryRail";
import {claimDestinationPhoto,destinationPhotoPath,withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {tripDestinationHotelHref} from "@/lib/travel/trip-direct-affiliate";
import {trackedHotelCityHref} from "@/lib/travel/klook-hotel-search";

type Card = {title:string;detail:string;href:string;city?:string;country?:string;venue?:string;category?:string;file?:string;editorial?:string};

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
  const now=new Date();
  const active=new Set(customerCampaigns("home").filter(c=>campaignActive(c,now.valueOf())&&promotionDestination(c.id,"home",now)).map(c=>"/go/promotions/"+c.id+"?placement=home"));
  const originalPicks = picks.flatMap(pick => {
    const photo = resolveLocationPhoto(media, "featured:"+pick.href, pick);
    if (!photo) return [];
    if (photo.credit) credits.push(photo.credit);
    return [<li key={pick.href} className="w-[78%] shrink-0 snap-start sm:w-[calc(50%_-_0.5rem)] lg:w-[calc(25%_-_0.75rem)]">
      <Link href={pick.href} prefetch={false} className="block overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <div className="relative aspect-[3/2] overflow-hidden"><Image src={photo.url} fill alt="" sizes="(max-width: 767px) 78vw, 25vw" loading="lazy" className="object-cover"/></div>
        <div className="p-3"><p className="text-xs text-[var(--text-soft)]">{pick.label}</p><strong className="text-[var(--text)]">{pick.title}</strong></div>
      </Link>
    </li>];
  });
  return <div className="min-w-0 bg-[var(--bg)]">
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-8 px-4 py-7 sm:px-6 sm:py-9">
      <DiscoveryRail credits={null}>{originalPicks}</DiscoveryRail>
      {sections.map(section=>{
        const cards=(section.cards as Card[]).flatMap(card=>{
          if(section.id==="offers"&&!active.has(card.href))return [];
          const slot=section.id+":"+card.title;
          const category=(card.category??"travel") as MediaCategory;
          let photo=card.city&&card.country
            ?resolveLocationPhoto(media,slot,{city:card.city,country:card.country,venue:card.venue})
            :media.resolveFor(slot,{slug:slot,category,scope:"app",preferredLicensed:card.file?licensedPhotoPool(category,"app").filter(p=>p.file===card.file):[],existingEditorial:card.editorial?[card.editorial]:[],alt:card.title+" category imagery"});
          if(!photo&&card.city&&card.country&&!card.venue){
            const alternate=claimDestinationPhoto(media,slot+":alternate",{city:card.city,countryCode:card.country});
            if(alternate)photo={url:destinationPhotoPath(alternate),identity:alternate.sha256,kind:"licensed-editorial",alt:alternate.subject,credit:{...alternate,category:"destination"}};
          }
          if(!photo)return [];
          if(photo.credit)credits.push(photo.credit);
          return [{...card,photo}];
        });
        if(!cards.length)return null;
        const mosaic=section.layout==="mosaic",offers=section.layout==="offers";
        return <Fragment key={section.id}><section aria-labelledby={"home-section-"+section.id} className="min-w-0">
          <header className="mb-4">
            <h2 id={"home-section-"+section.id} className="text-xl font-bold tracking-tight text-[var(--text)] sm:text-2xl">{section.title}</h2>
            <p className="mt-1 text-sm text-[var(--text-soft)]">{section.description}</p>
          </header>
          <ul className={mosaic?"flex min-w-0 snap-x gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-2 md:grid md:grid-cols-6 md:overflow-visible":offers?"grid min-w-0 gap-3 sm:grid-cols-2":"flex min-w-0 snap-x gap-3 overflow-x-auto overscroll-x-contain pb-2"}>
            {cards.map((card,index)=><li key={card.href} className={mosaic?"w-[78%] shrink-0 snap-start md:w-auto "+(index<2?"md:col-span-3":"md:col-span-2"):offers?"min-w-0":"w-[68%] shrink-0 snap-start sm:w-[calc(50%_-_0.375rem)] lg:w-[calc(25%_-_0.5625rem)]"}>
              <Link href={card.href} prefetch={false} className={"group flex min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] "+(offers?"flex-row-reverse items-stretch":"flex-col")}>
                <div className={"relative isolate shrink-0 overflow-hidden "+(offers?"aspect-square w-[34%]":"aspect-[16/10] w-full md:aspect-[2/1]")}>
                  <Image src={card.photo.url} alt="" fill loading="lazy" sizes={offers?"(max-width: 640px) 34vw, 180px":"(max-width: 767px) 78vw, 50vw"} className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"/>
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 p-3">
                  <div className="min-w-0"><h3 className="text-base font-semibold leading-snug text-[var(--text)]">{card.title}</h3><p className="mt-1 text-xs leading-relaxed text-[var(--text-soft)]">{card.detail}</p></div>
                  <ArrowUpRight size={17} className="shrink-0 text-[var(--gold)]" aria-hidden="true"/>
                </div>
              </Link>
              {card.city&&card.country&&card.href.startsWith("/hotels?")&&<div className="mt-2 flex flex-wrap gap-3 text-xs underline">{[tripDestinationHotelHref(card.city.toLowerCase().replaceAll(" ","-"),card.country),trackedHotelCityHref(card.city,card.country)].filter((href):href is string=>Boolean(href)).map((href,i)=><a key={href} href={href} target="_blank" rel="noopener noreferrer sponsored">{i===0?"Compare stays":"More accommodation options"}</a>)}</div>}
            </li>)}
          </ul>
        </section>{section.id==="world"&&<HomepageSupplierRails/>}</Fragment>;
      })}
      <PhotoCredits photos={credits}/>
    </div>
  </div>;
}
