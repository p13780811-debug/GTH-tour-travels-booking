import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, Building2, CalendarCheck, LifeBuoy, ShieldCheck } from "lucide-react";
import HotelBookingExperience from "@/components/hotel/HotelBookingExperience";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";
import MobileAppSection from "../[section]/page";

export const metadata: Metadata = { title: "Hotels | GTH PRO App" };
export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;

const cities = [
  { name: "Mumbai", country: "India", code: "IN", image: "/images/cities/mumbai.jpg" },
  { name: "New Delhi", country: "India", code: "IN", image: "/images/cities/delhi.jpg" },
  { name: "Goa", country: "India", code: "IN", image: "/images/cities/goa.jpg" },
  { name: "Dubai", country: "United Arab Emirates", code: "AE", image: "/images/cities/dubai.jpg" },
] as const;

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

export default async function AppHotels({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const directory=query.directory==="1"||query.view==="directory";
  if (directory) {
    return <MobileAppSection params={Promise.resolve({ section: "hotels" })} searchParams={Promise.resolve(query)} />;
  }

  return <main className="min-h-dvh min-w-0 overflow-x-clip bg-[var(--bg)] pb-[calc(90px+env(safe-area-inset-bottom))] text-[var(--text)]">
    <MobileAppHeader />
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 sm:px-6 sm:pt-8">
      <section aria-label="Hotel search" data-app-hotel-search="true"
        className="min-w-0 [&>.gth-hotel-booking]:my-0 [&>.gth-hotel-booking]:w-full [&>.gth-hotel-booking]:rounded-2xl [&>.gth-hotel-booking]:border [&>.gth-hotel-booking]:p-4 sm:[&>.gth-hotel-booking]:p-6">
        <Suspense fallback={<h1 className="text-2xl font-semibold">Find hotels</h1>}>
          <HotelBookingExperience searchPath="/app/hotels" compact />
        </Suspense>
      </section>

      <section aria-label="Booking information" className="grid gap-3 border-b border-[var(--border)] py-5 sm:grid-cols-3 sm:py-7">
        {bookingDetails.map(({ Icon, title, text }) => <div key={title} className="flex items-start gap-3 px-1">
          <Icon size={20} className="mt-0.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
          <div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-0.5 text-xs leading-5 text-[var(--text-soft)]">{text}</p></div>
        </div>)}
      </section>

      <section aria-labelledby="app-hotel-cities" className="py-6 sm:py-8">
        <h2 id="app-hotel-cities" className="text-xl font-semibold tracking-tight sm:text-2xl">Popular destinations</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cities.map(city => <Link key={city.name}
            href={{ pathname: "/app/hotels", query: { city: city.name, country: city.code } }}
            className="group min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
            <Image src={city.image} alt="" width={400} height={260}
              sizes="(max-width: 639px) 44vw, 250px" className="aspect-[1.7] w-full object-cover" />
            <div className="flex items-center justify-between gap-2 p-3">
              <div className="min-w-0"><h3 className="text-sm font-semibold">{city.name}</h3><p className="mt-0.5 text-xs text-[var(--text-soft)]">{city.country}</p></div>
              <ArrowUpRight size={15} className="shrink-0 text-[var(--gold)]" aria-hidden="true" />
            </div>
          </Link>)}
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
