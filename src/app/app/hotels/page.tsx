import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, CalendarCheck, LifeBuoy, ShieldCheck } from "lucide-react";
import AppHotelBooking from "@/components/mobile/AppHotelBooking";
import HotelOptionSelector from "@/components/hotel/HotelOptionSelector";
import AppPhotoCard from "@/components/mobile/AppPhotoCard";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import AppNearbyHotels from "./AppNearbyHotels";

export const metadata: Metadata = { title: "Hotels | GTH PRO App" };
export const dynamic = "force-static";
// Static booking shell: URL booking intent is already read by the existing
// HotelBookingExperience client component inside Suspense. Directory queries
// are rewritten to the separate dynamic directory route by middleware.

const collections = [
  { title: "Beach breaks", subtitle: "Goa, India", city: "Goa", code: "IN", image: "/images/app/goa.webp" },
  { title: "Hill retreats", subtitle: "Munnar, India", city: "Munnar", code: "IN", image: "/images/cities/munnar.jpg" },
  { title: "Heritage stays", subtitle: "Jaipur, India", city: "Jaipur", code: "IN", image: "/images/app/jaipur.webp" },
] as const;

const cities = [
  { title: "Mumbai", subtitle: "India", code: "IN", image: "/images/cities/mumbai.jpg" },
  { title: "New Delhi", subtitle: "India", code: "IN", image: "/images/cities/delhi.jpg" },
  { title: "Dubai", subtitle: "United Arab Emirates", code: "AE", image: "/images/app/dubai.webp" },
  { title: "Singapore", subtitle: "Singapore", code: "SG", image: "/images/app/singapore.webp" },
] as const;

function hotelCityHref(city: string, country: string) {
  return "/app/hotels?" + new URLSearchParams({ city, country }).toString();
}

const bookingDetails = [
  { Icon: CalendarCheck, title: "Live room options", text: "See availability and total prices for your dates." },
  { Icon: ShieldCheck, title: "Secure partner checkout", text: "Review room terms and cancellation before paying." },
  { Icon: LifeBuoy, title: "Help with your booking", text: "Use your confirmation for changes or support." },
];

const faqs = [
  ["Where do I pay for my hotel?", "Complete payment on the secure booking site. Review your total in the selected currency, including any taxes or local charges."],
  ["How do I know if a room is refundable?", "Check the selected rate’s cancellation deadline and any penalty before confirming. Terms can vary between rooms at the same hotel."],
  ["Can I browse hotels without dates?", "Yes. The hotel directory helps you explore places to stay. Add dates and guests in hotel search to check live rooms and rates."],
] as const;

export default function AppHotels() {
  return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
    <MobileAppHeader />
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 sm:px-6 sm:pt-8">
      <section aria-label="Hotel search" data-app-hotel-search="true"
        className="min-w-0 [&>.gth-hotel-booking]:my-0 [&>.gth-hotel-booking]:w-full [&>.gth-hotel-booking]:rounded-2xl [&>.gth-hotel-booking]:border [&>.gth-hotel-booking]:p-4 sm:[&>.gth-hotel-booking]:p-6">
        <Suspense fallback={<h1 className="text-2xl font-semibold">Find hotels</h1>}>
          <AppHotelBooking compact />
        </Suspense>
      </section>

      <Suspense fallback={null}><HotelOptionSelector /></Suspense>

      <Suspense fallback={<p role="status" className="py-4 text-sm text-[var(--text-soft)]">Finding hotels for your area…</p>}>
        <AppNearbyHotels />
      </Suspense>

      <section aria-labelledby="app-stay-collections" className="py-6 sm:py-9">
        <h2 id="app-stay-collections" className="text-2xl font-bold tracking-tight sm:text-3xl">Find your kind of stay</h2>
        <p className="mt-1 text-sm text-[var(--text-soft)]">Pick a destination to start checking rooms.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {collections.map((collection, index) => <div key={collection.city} className={index === 0 ? "col-span-2 sm:col-span-1" : undefined}>
            <AppPhotoCard title={collection.title} subtitle={collection.subtitle} image={collection.image}
              href={hotelCityHref(collection.city, collection.code)} wide={index === 0}
              sizes={index === 0 ? "(max-width: 639px) 94vw, 380px" : "(max-width: 639px) 47vw, 380px"} />
          </div>)}
        </div>
      </section>

      <section aria-labelledby="app-hotel-cities" className="border-t border-[var(--border)] py-6 sm:py-9">
        <h2 id="app-hotel-cities" className="text-2xl font-bold tracking-tight sm:text-3xl">Popular destinations</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {cities.map(city => <AppPhotoCard key={city.title} title={city.title} subtitle={city.subtitle}
            image={city.image} href={hotelCityHref(city.title, city.code)} />)}
        </div>
      </section>

      <section aria-labelledby="app-hotel-booking-details" className="border-t border-[var(--border)] py-6 sm:py-8">
        <h2 id="app-hotel-booking-details" className="text-xl font-bold tracking-tight sm:text-2xl">Before you book</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {bookingDetails.map(({ Icon, title, text }) => <div key={title} className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <Icon size={21} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
            <div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-0.5 text-xs leading-5 text-[var(--text-soft)]">{text}</p></div>
          </div>)}
        </div>
      </section>

      <nav aria-label="More ways to explore hotels" className="grid gap-2 sm:grid-cols-3">
        <Link href="/app/hotels?directory=1" className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><Building2 size={16} aria-hidden="true" /> Browse hotel directory</Link>
        <Link href="/app/destinations" className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold">Explore destinations</Link>
        <Link href="/app/packages" className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold">View travel packages</Link>
      </nav>

      <section aria-labelledby="app-hotel-faq" className="mt-7 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 sm:px-6">
        <h2 id="app-hotel-faq" className="py-4 text-lg font-semibold">Hotel booking FAQs</h2>
        {faqs.map(([question, answer]) => <details key={question} className="border-t border-[var(--border)] py-3">
          <summary className="min-h-8 cursor-pointer text-sm font-semibold">{question}</summary>
          <p className="mb-1 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">{answer}</p>
        </details>)}
      </section>
    </div>
  </main>;
}
