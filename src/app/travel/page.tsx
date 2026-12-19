import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import GlobalCategoryNavigation from "@/components/GlobalCategoryNavigation";
import MediaCredits from "@/components/media/MediaCredits";
import {TRAVEL_EDITORIAL} from "@/lib/media/mediaRegistry";
import {FLIGHT_DESTINATIONS,EXPERIENCE_COLLECTIONS} from "@/lib/travel/travel-editorial";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import type {MediaCategory} from "@/lib/media/mediaRegistry";
import {MODULE_HEROES,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import ShareTripPlanButton from "@/components/engagement/ShareTripPlanButton";
import ConnectedTravelEntry from "@/components/travel/ConnectedTravelEntry";
import {Suspense} from "react";
import workspaceStyles from "@/components/travel/ConnectedTravelWorkspace.module.css";
import styles from "./TravelLanding.module.css";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, BusFront, CarFront, Compass, Globe2, Hotel, MapPinned, Plane, ShieldCheck, Sparkles, Ticket, TrainFront, Ship } from "lucide-react";

export const metadata: Metadata = {
  title: "Global Travel | Flights, Hotels, Tours & More | GTH PRO",
  description: "Plan your next journey with GTH PRO: explore flights, hotels, tours, destination guides, airport transfers and ground transport around the world.",
  alternates: { canonical: "/travel" },
  openGraph: { title: "GTH PRO Travel — Explore the World", description: "Plan your next journey with GTH PRO: explore flights, hotels, tours, destination guides, airport transfers and ground transport around the world.", images: ["/maldives-bg.jpg"] },
};

const services = [
  { name: "Travel Packages", label: "BUILD YOUR OWN JOURNEY", href: "/travel/packages", img: MODULE_HEROES.packages.image, Icon: Sparkles, detail: "Combine return flights, stays, experiences and airport transfers in one personal travel plan." },
  { name: "Cruises", label: "CRUISE HOLIDAYS & DAY SAILINGS", href: "/cruises", img: "/images/cities/singapore.jpg", Icon: Ship, detail: "Explore cruise holidays, harbour sailings and dinner cruises, with detailed itineraries and booking options." },
  { name: "Flights", label: "FARES & FLIGHT SEARCH", href: "/flights", img: MODULE_HEROES.flights.image, Icon: Plane, detail: "Find international routes, compare travel dates and choose the flight that works for your journey." },
  { name: "Hotels", label: "HOTEL SEARCH & BOOKING", href: "/hotels", img: MODULE_HEROES.hotels.image, Icon: Hotel, detail: "Search stays worldwide and review current room options, prices and booking terms." },
  { name: "Tours & Activities", label: "GLOBAL EXPERIENCES", href: "/tours", img: "/images/mega/tours.jpg", Icon: Ticket, detail: "Browse travel experiences by destination and compare important operator and booking conditions." },
  { name: "Destinations", label: "EXPLORE THE WORLD", href: "/destinations", img: "/images/cities/paris.jpg", Icon: Globe2, detail: "Discover international destinations, city highlights and helpful planning information." },
  { name: "Airport Transfers", label: "GROUND TRANSPORT", href: "/transfers", img: "/images/mega/transfers.jpg", Icon: CarFront, detail: "Plan a journey from airport to accommodation and verify pickup terms with external providers." },
  { name: "Car Rentals", label: "SELF-DRIVE TRAVEL", href: "/cars", img: "/images/mega/transfers.jpg", Icon: CarFront, detail: "Plan car hire, pickup dates and vehicle requirements worldwide." },
  { name: "Travel Insurance", label: "SAFER TRAVEL PLANNING", href: "/insurance", img: "/images/mega/insurance.jpg", Icon: ShieldCheck, detail: "Review medical coverage, exclusions, claims and cancellation terms before considering a policy." },
] as const;
const additional = [
  { name: "Bus Travel", href: "/bus", Icon: BusFront, detail: "Explore road connections and bus journeys." },
  { name: "Train Travel", href: "/train", Icon: TrainFront, detail: "Plan rail journeys and explore booking options." },
  { name: "Ferry Travel", href: "/ferry", Icon: Ship, detail: "Ferries, speedboats and island connections across supported routes." },
  { name: "Airport Explorer", href: "/travel/airports", Icon: Plane, detail: "Explore airport codes, city connections and onward journey planning." },
  { name: "Experiences", href: "/activities", Icon: Sparkles, detail: "Destination activities and discovery." },
  { name: "Deals & offers", href: "/travel/deals", Icon: Sparkles, detail: "Browse destination experiences and provider-managed deals, without invented discount claims." },
  { name: "Travel Guides", href: "/guides", Icon: BookOpen, detail: "Research and booking checklists." },
  { name: "Travel Blog", href: "/blog", Icon: Compass, detail: "Articles for thoughtful travel planning." },
  { name: "Global Marketplace", href: "/mega-aggregator", Icon: MapPinned, detail: "Explore the full range of GTH PRO travel services." },
] as const;

export default function TravelHomePage() {
 const media=createMediaResolverSession([MODULE_HEROES.travel.image,TRAVEL_EDITORIAL.paris,TRAVEL_EDITORIAL.flights,...FLIGHT_DESTINATIONS.map(item=>item.image),...EXPERIENCE_COLLECTIONS.map(item=>item.image)]);
 const categories:Record<string,MediaCategory>={"/travel/packages":"travel","/cruises":"cruises","/flights":"flights","/hotels":"hotel","/tours":"tour","/destinations":"destination","/transfers":"transfers","/cars":"cars","/insurance":"insurance"};
 const cards=services.map(service=>({...service,photo:media.resolve({slug:service.href,category:categories[service.href]??"travel",existingEditorial:[service.img],alt:service.name})}));
  return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
  <GlobalCategoryNavigation/>
    <section aria-label="Travel inspiration" className="mx-auto min-w-0 max-w-7xl px-3 pt-3 md:hidden"><div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)]"><div className="p-5"><p className="text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">GTH PRO Travel</p><h2 className="mt-2 text-3xl font-bold leading-tight">Your next journey, beautifully connected.</h2><p className="mt-2 text-sm text-[var(--text-soft)]">Flights, stays, tours and unforgettable destinations.</p><nav aria-label="Travel quick links" className="mt-3 flex flex-wrap gap-2">{[["Hotels","/hotels"],["Flights","/flights"],["Tours","/tours"],["Packages","/travel/packages"]].map(([label,href])=><Link key={href} href={href} prefetch={false} className="gth-btn inline-flex min-h-10 items-center rounded-xl px-3 text-xs font-semibold">{label}</Link>)}</nav></div><div className="relative aspect-[16/8]"><Image src={MODULE_HEROES.travel.image} alt="Tropical island travel inspiration" fill priority sizes="100vw" className="object-cover"/></div><p className="px-5 py-2 text-xs text-[var(--text-soft)]">Travel inspiration</p></div></section>
    <div className="hidden md:block"><section className={styles.hero} data-travel-hero="true">
      <div className={styles.copy}>
        <p className={styles.eyebrow}><Globe2 size={14} aria-hidden="true"/> GTH PRO · YOUR WORLD, CONNECTED</p>
        <h1>Your next journey,<br/><span>beautifully connected.</span></h1>
        <p className={styles.description}>Find a stay you love, a flight that fits and experiences you’ll remember. Your next adventure starts here.</p>
        <div className={styles.heroLinks}><span><ShieldCheck size={14} aria-hidden="true"/>Explore. Compare. Book with confidence.</span><Link prefetch={false} href="/destinations">Discover destinations <ArrowUpRight size={13} aria-hidden="true"/></Link></div>
      </div>
      <div className={styles.visual} aria-label="Destination inspiration">
        <div className={styles.mainPhoto}><Image src={MODULE_HEROES.travel.image} fill priority sizes="(max-width:760px) 1px, 310px" alt="Tropical island scenery in the Maldives"/><div className={styles.photoCaption}><span>A little inspiration</span>Somewhere you’ve always wanted to go.</div></div>
        <div className={styles.smallPhoto}><Image src="/images/cities/paris.jpg" fill sizes="(max-width:760px) 1px, 210px" alt="Paris destination scenery"/></div>
        <div className={styles.smallPhoto}><Image src="/images/mega/flights.jpg" fill sizes="(max-width:760px) 1px, 210px" alt="Flight journey inspiration"/></div>
      </div>
    </section></div>
      <div data-travel-floating-search="true" className="relative z-10 mx-auto mt-3 max-w-7xl md:mt-0"><Suspense fallback={<section className={workspaceStyles.workspace} aria-label="Travel search"><div className={workspaceStyles.searchCard}><div className={workspaceStyles.searchTop}><h2>Where will you go next?</h2></div><nav aria-label="Open a travel search" className={workspaceStyles.categoryLinks}><Link prefetch={false} href="/hotels?view=booking">Search hotels</Link><Link prefetch={false} href="/flights">Search flights</Link><Link prefetch={false} href="/activities">Find experiences</Link></nav><p role="status" className={workspaceStyles.loading}>Preparing your travel search. You can also open a travel search above.</p></div></section>}><ConnectedTravelEntry countries={HOTEL_COUNTRIES}/></Suspense></div>
      <TravelSectionNav />
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6"><section aria-labelledby="unified-transport-entry" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6"><div className="min-w-0"><h2 id="unified-transport-entry" className="text-xl font-semibold">Plan your entire transport journey</h2><p className="mt-2 text-sm text-[var(--text-soft)]">Flights, rail, buses, ferries, airport pickups, car rentals and cruises in one connected workspace.</p></div><Link prefetch={false} href="/transport" className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold">Open transport marketplace <ArrowRight size={16} aria-hidden="true"/></Link></section></div>
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6"><div className="gth-glass rounded-2xl border border-[var(--border)] p-4 sm:p-6"><h2 className="text-lg font-semibold">Plan a trip with friends</h2><p className="mt-2 text-xs text-[var(--text-soft)]">Choose a city and share a ready-to-send trip invitation with hotel and flight research links. No live deal or price is claimed.</p><ShareTripPlanButton title="Weekend / festival group trip" path="/travel"/></div></div>

    <section aria-labelledby="travel-services" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-soft)]">Explore GTH PRO Travel</p><h2 id="travel-services" className="mt-3 text-3xl font-bold md:text-5xl">Every journey starts here.</h2></div>
        <p className="max-w-md text-sm leading-7 text-[var(--text-soft)]">Explore stays, flights and experiences for your next trip. Prices and availability must be confirmed with booking providers.</p>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({name,label,href,photo,Icon,detail})=><Link prefetch={false} key={href} href={href} className="group min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)] transition-transform hover:-translate-y-1">
          <div className="relative aspect-[16/10] overflow-hidden">
            {photo?<Image src={photo.url} alt={isIllustrativeVisual(photo.url)?"":photo.alt} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105"/>:<div className="absolute inset-0 flex items-center justify-center text-[var(--text-soft)]"><Icon size={28} aria-hidden="true"/></div>}
            {photo&&isIllustrativeVisual(photo.url)&&<span className="absolute top-2 right-2 z-10 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Travel inspiration</span>}

            <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--text)]"><Icon size={15}/> {label}</span>
          </div>
          <div className="p-5 md:p-6"><h3 className="flex items-center justify-between gap-2 text-xl font-bold">{name}<ArrowUpRight size={20}/></h3><p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">{detail}</p><span className="gold-text mt-5 inline-flex items-center gap-2 text-sm font-semibold">Open {name} <ArrowRight size={16}/></span></div>
        </Link>)}
      </div>
      <MediaCredits selections={cards.map(card=>card.photo)}/>
    </section>
    <section aria-labelledby="more-travel" className="border-y border-[var(--border)] bg-[var(--card)]/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-soft)]">Beyond the booking search</p><h2 id="more-travel" className="mt-3 text-3xl font-bold md:text-4xl">Explore the full Travel ecosystem.</h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {additional.map(({name,href,Icon,detail})=><Link prefetch={false} key={href} href={href} className="gth-glass group flex min-h-32 items-start gap-4 rounded-2xl border border-[var(--border)] p-5 transition-transform hover:-translate-y-1"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]"><Icon size={22}/></span><span className="min-w-0 flex-1"><span className="flex justify-between gap-2 font-bold">{name}<ArrowRight size={17}/></span><span className="mt-2 block text-sm leading-6 text-[var(--text-soft)]">{detail}</span></span></Link>)}
        </div>
      </div>
    </section>
    <section className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between md:py-16">
      <div className="max-w-2xl"><h2 className="text-2xl font-bold md:text-3xl">One ecosystem. Independent experiences.</h2><p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">Explore travel and property research in one place. Confirm current room availability and final fares before booking.</p></div>
      <Link prefetch={false} href="/real-estate" className="gth-glass inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-6 text-sm font-bold">Real Estate <ArrowUpRight size={17}/></Link>
    </section>
   <PartnerSpotlight placement="travel" mediaSession={media}/>
  </main>;
}
