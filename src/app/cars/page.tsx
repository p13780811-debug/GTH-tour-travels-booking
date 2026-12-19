import {journeyGalleryPhotoPaths} from "@/lib/travel/journey-gallery-data";
import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import JourneyGallery from "@/components/travel/JourneyGallery";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import MediaCredits from "@/components/media/MediaCredits";
import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, BadgeInfo, CalendarCheck, CircleHelp, CreditCard, Globe2, KeyRound, MapPinned, ShieldCheck } from "lucide-react";
import CarRentalPlanner from "@/components/travel/CarRentalPlanner";
import {TravelpayoutsCarWidget} from "@/components/travel/TransportClientSurfaces";
import TravelPartnerSearch from "@/components/travel/TravelPartnerSearch";
import GroundTravelNav from "@/components/travel/GroundTravelNav";

export const metadata: Metadata = {
  title: "Worldwide Car Rental & Self-Drive Booking | GTH PRO Travel",
  description: "Explore worldwide car rental options for airport pickups, city breaks, family trips and one-way journeys. Compare vehicle options and rental terms.",
  alternates: { canonical: "/cars" },
  openGraph: {
    title: "Global Car Rentals & Airport Pickup | GTH PRO",
    description: "Explore worldwide car rental options for airport pickups, city breaks, family trips and one-way journeys. Compare vehicle options and rental terms.",
    images: ["/images/mega/transfers.jpg"],
    type: "website",
  },
};

const bookingChecks = [
  {title:"Driver eligibility",info:"Check minimum age, licence requirements, international permit rules and extra driver fees.",Icon:KeyRound},
  {title:"Final payable amount",info:"Review the full rental total, currency, deposit or card hold, airport surcharges and applicable taxes.",Icon:CreditCard},
  {title:"Coverage and excess",info:"Read the excess/deductible, exclusions, fuel policy, mileage and collision-damage conditions.",Icon:ShieldCheck},
  {title:"Pickup and returns",info:"Confirm desk hours, flight delay process, late return fees, country restrictions and after-hours terms.",Icon:CalendarCheck},
] as const;
const providers = [
  {name:"Compare car hire",website:approvedDiscoveryHref("https://www.discovercars.com/"),description:"Explore self-drive cars for your dates."},
  {name:"Rental options",website:approvedDiscoveryHref("https://www.rentalcars.com/"),description:"Compare included mileage and pickup locations."},
  {name:"Vehicle categories",website:approvedDiscoveryHref("https://www.qeeq.com/"),description:"Check seat capacity and one-way options."},
] as const;
const faqs = [
  {q:"Can I book a rental car directly with GTH PRO?",a:"No. GTH PRO provides a planning interface, affiliate partner widgets and links to independent booking suppliers. A rental provider confirms the vehicle and completes the reservation."},
  {q:"How does the destination search work?",a:"Use the affiliate rental search form to choose pickup, return and dates on the provider. The optional destination discovery and planning checklist do not transfer all rental details."},
  {q:"Can I rent in a different country or city?",a:"The planner supports international locations. Choose a pickup city in the rental search. Supported locations depend on the individual supplier."},
  {q:"Can I return the car at another location?",a:"Some suppliers allow one-way returns, subject to availability and possible additional charges. Confirm return location and fees on the supplier website."},
  {q:"Is airport transfer the same as car rental?",a:"No. A car rental generally involves driving yourself; an airport transfer typically includes a driver. You can explore both options through GTH PRO."},
] as const;

export default function CarsPage() {
  const reservedPhotos=journeyGalleryPhotoPaths("cars");
  const photo=createMediaResolverSession().resolve({slug:"cars:hero",category:"cars",alt:"Representative rental car"});
  return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
    <section className="relative isolate overflow-hidden border-b border-[var(--border)]" data-travel-hero="true">
      {photo&&<Image src={photo.url} alt="" fill priority sizes="100vw"
        className="absolute inset-0 -z-20 object-cover opacity-80"/>}
      <div className="absolute inset-0 -z-10 bg-[var(--bg)]/70"/>
      <div className="mx-auto max-w-7xl px-4 py-3 sm:py-8 sm:px-6 md:py-10">
        <p className="hidden sm:inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--gold)]">
          <Globe2 size={16}/> GTH PRO · Worldwide Travel
        </p>
        <h1 className="mt-1 sm:mt-5 max-w-4xl text-2xl sm:text-4xl font-bold tracking-tight md:text-6xl">Rent a car. Explore more of the world.</h1>
        <p className="hidden sm:block mt-5 max-w-3xl text-base leading-8 text-[var(--text-soft)]">
          Compare pickup locations, vehicle sizes and return options.
        </p>
        <nav aria-label="Car rental quick links" className="mt-3 flex flex-wrap gap-3">
          <a href="#car-rental-offers" className="gth-btn-gold inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-semibold">Find a car <ArrowRight size={16}/></a>
          <a href="#rental-planner-heading" className="hidden sm:inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 font-semibold">Plan your rental <ArrowUpRight size={16}/></a>
          <Link href="/transfers" className="hidden sm:inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 font-semibold">Chauffeured airport transfers</Link>
        </nav>
      </div>
    </section>
      <TravelSectionNav />

    <div className="mx-auto max-w-7xl space-y-6 px-4 py-3 sm:py-6 sm:px-6">
      <GroundTravelNav/>
      <TravelpayoutsCarWidget />
      <TransportPromos mode="cars" exclude={reservedPhotos}/>
      <JourneyGallery mode="cars"/>
      <TransportSights exclude={reservedPhotos} mode="cars"/>
      <details className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><summary className="cursor-pointer font-semibold">Plan rental details or explore another destination</summary><div className="mt-4 space-y-4"><CarRentalPlanner /><TravelPartnerSearch kind="cars" /></div></details>

      <section aria-labelledby="worldwide-search-heading">
        <h2 id="worldwide-search-heading" className="mt-3 text-2xl font-semibold">Search rentals worldwide</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--text-soft)]">
          Compare pickup desks, fuel policies and return times.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {providers.map(provider=><article key={provider.name} className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
            <h3 className="text-xl font-semibold">{provider.name}</h3>
            <p className="mt-3 flex-1 text-sm leading-7 text-[var(--text-soft)]">{provider.description}</p>
            <a href={provider.website} target="_blank" rel="noopener noreferrer"
              className="gth-btn-gold mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold">
              Open rental search <ArrowUpRight size={16}/>
            </a>
          </article>)}
        </div>
      </section>


      <section aria-labelledby="booking-checklist-heading">
        <h2 id="booking-checklist-heading" className="text-2xl font-semibold">Before you confirm a rental</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {bookingChecks.map(({title,info,Icon})=><div key={title} className="flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <Icon size={23} className="mt-1 shrink-0 text-[var(--gold)]" aria-hidden="true"/>
            <div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-[var(--text-soft)]">{info}</p></div>
          </div>)}
        </div>
      </section>

      <section aria-label="Related ground transportation" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8">
        <div className="flex items-start gap-3"><MapPinned size={26} className="mt-1 text-[var(--gold)]"/>
          <div><h2 className="text-2xl font-semibold">Need a driver instead?</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--text-soft)]">
              Arrange a ride from the terminal to your stay.
            </p></div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/transfers" className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-5 font-semibold">Plan airport transfer <ArrowRight size={16}/></Link>
          <a href={approvedDiscoveryHref("https://tpo.lv/GFuzmgYk")} rel="sponsored noopener noreferrer" target="_blank"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-5 font-semibold">
            Explore airport pickups <ArrowUpRight size={16}/>
          </a>
        </div>
      </section>

      <section aria-labelledby="rental-faq-heading">
        <h2 id="rental-faq-heading" className="flex items-center gap-2 text-2xl font-semibold"><CircleHelp className="text-[var(--gold)]"/> Car rental FAQs</h2>
        <div className="mt-5 space-y-3">{faqs.map(({q,a})=><details key={q} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <summary className="cursor-pointer font-semibold">{q}</summary>
          <p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">{a}</p>
        </details>)}</div>
      </section>
      <nav aria-label="Continue planning your journey" className="flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/flights" className="underline">Flights</Link><Link href="/hotels" className="underline">Hotels</Link>
        <Link href="/transfers" className="underline">Airport Transfers</Link><Link href="/bus" className="underline">Bus</Link>
        <Link href="/train" className="underline">Rail</Link><Link href="/destinations" className="underline">Destinations</Link>
      </nav>
      <p data-nosnippet="" className="flex items-start gap-2 text-xs leading-6 text-[var(--text-soft)]">
        <BadgeInfo size={17} className="mt-1 shrink-0"/> Partner widgets may earn GTH PRO an affiliate commission. <Link href="/affiliate-disclosure" className="underline">Affiliate disclosure</Link>.
      </p>
    </div>
    <div className="mx-auto max-w-7xl px-4 sm:px-6"><MediaCredits selections={[photo]}/></div>
   <PartnerSpotlight placement="cars"/>
  </main>;
}
