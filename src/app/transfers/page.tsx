import {transferJourneyCategories,transferAirportSpotlights,transferSuppliers} from "@/lib/travel/transferHubCatalog";
import {journeyGalleryPhotoPaths} from "@/lib/travel/journey-gallery-data";
import {TransportPromos,TransportSights} from "@/components/travel/TransportDiscovery";
import JourneyGallery from "@/components/travel/JourneyGallery";
import PlannedAirportTransfer from "@/components/travel/PlannedAirportTransfer";
import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory";
import type { Metadata } from "next";
import TravelServicePage from "@/components/travel/TravelServicePage";
import TransportPlanner from "@/components/travel/TransportPlanner";
import {TransferProviderWidgets} from "@/components/travel/TransportClientSurfaces";
import AirportJourneyServices from "@/components/travel/AirportJourneyServices";
import TravelPartnerSearch from "@/components/travel/TravelPartnerSearch";
import TransferAirportFinder from "@/components/travel/TransferAirportFinder";
import TransferHubShowcase from "@/components/travel/TransferHubShowcase";
import Link from "next/link";
import { ArrowRight, CarFront, MapPin } from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: "/transfers" },
  title: "Airport Transfer Hub | Private Pickups, Shuttles & Partners | GTH PRO",
  description: "Plan airport transfers, private pickups and shuttle journeys worldwide. Explore arrival airports and find transport options for your onward trip.",
  openGraph: { title: "GTH Mobility | Airport Transfers & Private Pickups | GTH PRO", description: "Plan airport transfers, private pickups and shuttle journeys worldwide. Explore arrival airports and find transport options for your onward trip.", url: "/transfers", type: "website", images: ["/images/mega/transfers.jpg"] },
};

export default function TransfersPage() {
  const mediaSession=createMediaResolverSession();
  const reservedPhotos=[
    ...journeyGalleryPhotoPaths("transfers"),
    ...[...transferJourneyCategories,...transferAirportSpotlights,...transferSuppliers].map(card=>card.image),
  ];
  return (<>
    <TravelServicePage
      mediaSession={mediaSession}
      searchFirstLayout
      eyebrow="GTH PRO · Airport pickups"
      title="Airport transfers, built around your journey"
      description="Choose your pickup point and compare rides to your stay."
      image="/images/mega/transfers.jpg"
      whatToCheck={[
        "Confirm exact terminal, pickup point and flight arrival or departure time.",
        "Allow appropriate time for immigration, baggage collection and terminal transfers.",
        "Check luggage capacity, child seats, meeting instructions and waiting time.",
        "Review the final price, refund policy and provider support contact before paying.",
      ]}
      partners={[
        { name: "Private airport pickup", url: approvedDiscoveryHref("https://tpo.lv/GFuzmgYk"), actionLabel: "Explore pickup options", description: "Compare meeting points and pickup options." },
      ]}
    >
      <Link href="/transport" className="gth-btn mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold">Explore all transport modes <ArrowRight size={16} aria-hidden="true"/></Link>
      <nav aria-label="Airport transfers quick links" className="mb-7 grid min-w-0 gap-3 sm:grid-cols-3">
        <a href="#transfer-provider-heading" className="gth-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">
          <CarFront size={18} aria-hidden="true" /> Compare transfer providers <ArrowRight size={16} aria-hidden="true" />
        </a>
        <a href="#airport-pickup-lookup" className="gth-glass inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-semibold">
          <MapPin size={18} aria-hidden="true" /> Find your airport
        </a>
        <Link href="/travel/airports" className="gth-glass inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-semibold">
          Airport Explorer <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </nav>
      <TransportPromos mode="transfer" exclude={reservedPhotos}/>
      <JourneyGallery mode="transfers"/>
      <TransportSights exclude={reservedPhotos} mode="transfer"/>
      <TransferHubShowcase mediaSession={mediaSession} />
      <TransferAirportFinder />
      <PlannedAirportTransfer/>
      <TransferProviderWidgets />
      <details className="gth-glass mb-10 min-w-0 rounded-2xl border border-[var(--border)] p-4 sm:p-6">
        <summary className="cursor-pointer text-sm font-bold">
          More transfer experiences with GTH Mobility
        </summary>
        <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">
          Explore activities and rides at your destination.
        </p>
        <div className="mt-4"><TravelPartnerSearch kind="transfers" /></div>
      </details>
      <PartnerSpotlight placement="transfers" mediaSession={mediaSession}/>
      <AirportJourneyServices />
      <div className="mb-5">
        <h2 className="text-xl font-bold">Optional journey checklist</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">If you are still planning, review pickup details below. This checklist does not transfer your answers into the supplier widgets.</p>
      </div>
      <TransportPlanner mode="transfer" />
      <details className="my-4 text-sm text-[var(--text-soft)]">
        <summary className="cursor-pointer">Booking responsibilities</summary>
        An external provider handles your booking. GTH PRO does not dispatch vehicles, guarantee availability, or process transport reservations.
      </details>
    </TravelServicePage>
    <p data-nosnippet="" className="mx-auto max-w-7xl px-4 pb-5 text-xs text-[var(--text-soft)]">Affiliate disclosure: GTH PRO may earn a commission when you book through a partner. <Link href="/affiliate-disclosure" className="underline">Affiliate disclosure</Link></p>
    </>
  );
}
