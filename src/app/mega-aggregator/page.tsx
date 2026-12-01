import {LEGACY_EDITORIAL} from "@/lib/media/mediaRegistry";
import {approvedDiscoveryHref,reviewedExperienceProductHref} from "@/lib/router/deepLinkFactory";
// File: src/app/mega-aggregator/page.tsx
import React from "react";
import Image from "next/image";
import Link from "next/link"
import EcosystemUnifiedSearch from "./EcosystemUnifiedSearch";
import EcosystemHeroCarousel from "./EcosystemHeroCarousel";
import FeaturedDestinationsSlider from "@/components/home/FeaturedDestinationsSlider"
import GTHNetwork from "@/components/sections/GTHNetwork";
import styles from "./Gateway.module.css";
import EcosystemPillars from "@/components/sections/EcosystemPillars";
import EcosystemHub from "./EcosystemHub";


// Editorial gateway: full worldwide inventory remains on /destinations.
export const dynamic = "force-static";
export const metadata = {
    title: "GTH PRO Global Gateway | Travel, Real Estate, Tenders & Tickets",
    description: "GTH PRO connects international travel discovery, real estate intelligence and tender opportunity research in one four-pillar global ecosystem.",
    alternates: { canonical: "/mega-aggregator" },
    keywords: ["GTH PRO", "global travel", "flights", "hotels", "tours", "real estate", "tender intelligence", "worldwide tickets", "stadium events"],
    openGraph: {
        title: "GTH PRO — One Ecosystem. Four Global Pillars.",
        description: "Explore travel, real estate, tender intelligence and worldwide tickets through one connected global gateway.",
        images: [LEGACY_EDITORIAL.travelSocial],
    },
};

const partners = [
    { name: "Kolkata River Cruise", reward: "", description: "Owner-authorized Kolkata Hooghly River cruise. Verify supplier dates and final prices.", image: "/images/mega/tours.jpg", link: reviewedExperienceProductHref("https://www.getyourguide.com/kolkata-l275/kolkata-hooghly-river-sunset-cruise-with-snacks-drinks-t1250175/?partner_id=DF3NBKA&utm_medium=online_publisher&cmp=gthpro_cruises_kolkata")??"/cruises" },
    { name: "Explore Experiences", original: "GTH Experiences", reward: "", description: "Discover GTH Experiences through provider-operated booking handoffs; confirm final prices with the supplier", image: "/images/mega/klook.jpg", link: approvedDiscoveryHref("https://klook.tpo.lv/IKb6eSUe") },
    { name: "Airport Pickups", original: "GTH Mobility", reward: "", description: "Explore airport transfer availability and supplier pickup terms", image: "/images/mega/welcome.jpg", link: approvedDiscoveryHref("https://tpo.lv/GFuzmgYk") },
    { name: "Flight Compensation", original: "GTH Travel Assist", reward: "", description: "Check independent flight-disruption eligibility and claim services", image: "/images/mega/airhelp.jpg", link: approvedDiscoveryHref("https://airhelp.tpo.lv/W9baN8JY") },
    { name: "Travel Insurance", original: "EKTA", reward: "", description: "Review independent travel insurance terms, coverage and exclusions", image: "/images/mega/ekta.jpg", link: approvedDiscoveryHref("https://ektatraveling.tpo.lv/zRNsrOPf") },
];

const featuredCities = [
    { name: "Paris", slug: "paris", image_url: "/images/app/paris.webp" },
    { name: "Goa", slug: "goa", image_url: "/images/app/goa.webp" },
    { name: "Bali", slug: "bali", image_url: "/images/app/bali.webp" },
    { name: "Dubai", slug: "dubai", image_url: "/images/app/dubai.webp" },
    { name: "Tokyo", slug: "tokyo", image_url: "/images/app/tokyo.webp" },
];

export default function MegaAggregator() {
    const citiesToShow = featuredCities;
    return (
        <div className="w-full transition-colors duration-300">
          <div className={styles.gateway} data-gth-gateway="true">
            <EcosystemHeroCarousel gateway />

            <div className="mx-auto mt-5 w-full max-w-7xl px-3 pb-6 sm:px-6">
                <EcosystemUnifiedSearch />
            </div>
            <nav aria-label="GTH PRO app and Research Desk"
                className="mx-auto grid w-full max-w-xl grid-cols-2 gap-2 px-3 pb-5 sm:gap-3 sm:px-6">
                <Link href="/app" className="gth-btn-gold inline-flex min-h-12 min-w-0 items-center justify-center rounded-xl px-2 py-3 text-center text-xs font-bold sm:text-sm">
                    Open GTH PRO App Home
                </Link>
                <Link href="/app/board" className="inline-flex min-h-12 min-w-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] px-2 py-3 text-center text-xs font-bold text-[var(--text)] sm:text-sm">
                    My Research Desk
                </Link>
            </nav>

            <div className="mx-auto max-w-7xl px-4 pb-5 text-center">
                <Link href="/maldives-elite-escape" className="gth-btn inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold">Maldives Elite Escape</Link>
            </div>
            <EcosystemPillars gateway />
            <EcosystemHub gateway />
            {/* RIGHT CONTENT */}
            <div className="flex-1 min-w-0">

                {/* Source-backed destination discovery, no fixed hotel price claims. */}


                <FeaturedDestinationsSlider cities={citiesToShow} gateway />
                <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6"><Link href="/destinations" prefetch={false} className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">Browse all destinations</Link></div>







                <section id="providers" aria-label="Connected and approved provider programmes">
                    <GTHNetwork partners={partners} discoveryOnly gateway />
                </section>




                {/* Editorial guides use the established global GTH glass/card system.
                    No manually defined black backgrounds, gradients or image overlays. */}
                <section id="insights" className="py-12 md:py-16">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6">
                        <div className="mb-7">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gold)]">Research & guidance</p>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">Travel intelligence & practical guides</h2>
                            <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">Useful information before you choose a destination or booking partner.</p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {[
                                {title:"Destination Research Guide",detail:"Useful checks before choosing a destination",image:"/images/app/goa.webp",href:"/blog/research-a-new-destination"},
                                {title:"Hotel Booking Checklist",detail:"Room rates, taxes and cancellation terms",image:"/images/app/paris.webp",href:"/blog/hotel-booking-checklist"},
                                {title:"How to Compare Flight Fares",detail:"Baggage, fare rules and connections",image:"/images/app/dubai.webp",href:"/blog/how-to-compare-flight-fares"},
                            ].map(guide=>(
                                <Link href={guide.href} key={guide.href} prefetch={false}
                                    className="gth-glass group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] transition-colors hover:border-[var(--gold)]">
                                    <div className="relative h-40 w-full shrink-0 overflow-hidden">
                                        <Image src={guide.image} alt="" fill unoptimized sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw"
                                            className="object-cover transition-transform duration-300 group-hover:scale-105" />
                                    </div>
                                    <div className="flex flex-1 flex-col gap-2 p-4">
                                        <h3 className="text-lg font-semibold text-[var(--text)]">{guide.title}</h3>
                                        <p className="flex-1 text-sm leading-6 text-[var(--text-soft)]">{guide.detail}</p>
                                        <span className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[var(--text)]">Read guide <span aria-hidden="true">↗</span></span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

            </div>




          </div>
        </div>
    );
}
