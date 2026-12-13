import TravelSectionNav from "@/components/travel/TravelSectionNav";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3, Compass, Hotel, MapPin, Plane, ShieldCheck, Ticket } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import {isPublicLaunch,siteUrl} from "@/lib/seo/site";
import {airportSearchMeta,airportQuestions,airportSchema,detailRobots} from "@/lib/seo/detail-route-seo";
import {airportPlanningLinks} from "./planning-links";
import { airportByCode, airports } from "@/lib/travel/nuiteeAirportDirectory";

type Props = { params: Promise<{ iata: string }> };

// OpenNext production returned 404 for all sixteen SSG airport paths despite
// successful prerendering. Render this small, static-data-only guide through
// the normal runtime instead of depending on an incremental-cache entry.
export const dynamic = "force-dynamic";

// Keep the original finite, lowercase public route contract.
function publicAirport(iata: string) {
  if (typeof iata !== "string" || !/^[a-z]{3}$/.test(iata)) return undefined;
  return airportByCode(iata);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { iata } = await params;
  const airport = publicAirport(iata);
  if (!airport) notFound();
  const {title,description}=airportSearchMeta(airport);
  return {
    title:{absolute:title+" | GTH PRO"},description,
    robots:detailRobots(isPublicLaunch()),
    alternates: { canonical: `/travel/airports/${airport.code.toLowerCase()}` },
    openGraph:{title,description,type:"website",url:`/travel/airports/${airport.code.toLowerCase()}`,
      images:[{url:"/images/mega/flights.jpg",alt:"Flight and airport travel planning illustration"}]},
    twitter:{card:"summary_large_image",title,description,images:[{url:"/images/mega/flights.jpg",alt:"Flight and airport travel planning illustration"}]},
  };
}

export default async function AirportGuidePage({ params }: Props) {
  const { iata } = await params;
  const airport = publicAirport(iata);
  if (!airport) notFound();

  const hotelSearchHref="/hotels?"+new URLSearchParams({view:"booking",city:airport.city,country:airport.countryCode});
  const {flights:flightHref,hotels:hotelHref,transfer:transferHref}=await airportPlanningLinks(airport,hotelSearchHref);
  const questions=airportQuestions(airport);
  const canonical=siteUrl("/travel/airports/"+airport.code.toLowerCase());
  const otherAirports = airports
    .filter(item => item.code !== airport.code && item.countryCode === airport.countryCode)
    .slice(0, 5);
  // Destination hints go to existing discovery pages, without new API requests.
  // No hotel inventory, event ticket availability or proximity is inferred.
  const tourHref="/tours?"+new URLSearchParams({city:airport.city});
  const ticketsHref="/tickets?"+new URLSearchParams({q:airport.city});

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {isPublicLaunch()&&<JsonLd data={airportSchema(airport,canonical,siteUrl("/travel/airports"))}/>}
      <TravelSectionNav />
      <article>
        <header className="border-b border-[var(--border)] bg-[var(--card)]">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-12">
            <Link href="/travel/airports" className="inline-flex items-center gap-2 text-sm text-[var(--text-soft)] underline">
              <ArrowLeft size={16} aria-hidden="true" /> All airports
            </Link>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-soft)]">GTH PRO · Airport planning guide</p>
            <h1 className="mt-2 max-w-4xl break-words text-3xl font-bold leading-tight md:text-5xl">{airport.name} ({airport.code})</h1>
            <p className="mt-4 text-base text-[var(--text-soft)]">{airport.city}, {airport.country} · {airport.code}</p>
            <nav aria-label="Airport booking options" className="mt-5 grid min-w-0 gap-2 sm:grid-cols-3">
              <Link prefetch={false} href={flightHref} className="gth-btn-gold flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold"><Plane size={17} className="shrink-0" aria-hidden="true"/> Flights to {airport.code}</Link>
              <Link prefetch={false} href={hotelHref} className="gth-btn flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold"><Hotel size={17} className="shrink-0" aria-hidden="true"/> Find nearby hotels</Link>
              <Link prefetch={false} href={transferHref} className="gth-btn flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold"><MapPin size={17} className="shrink-0" aria-hidden="true"/> Private airport transfers</Link>
            </nav>
            <p className="mt-3 text-xs leading-5 text-[var(--text-soft)]">Hotel search starts with {airport.city}; confirm distance to {airport.code}. Check transfer coverage, pickup and fares with the booking provider.</p>
            <p className="mt-4 max-w-3xl text-sm leading-7 md:text-base">{airport.description}</p>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl gap-9 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <section aria-labelledby="airport-info">
              <h2 id="airport-info" className="text-2xl font-bold">Airport reference details</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">
                Airport reference information was checked against connected source data on 5 November 2026.
                This page does not make a live fare request, create a booking or guarantee a route is operating.
              </p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  ["IATA code", airport.code],
                  ["ICAO code", airport.icao],
                  ["City", airport.city],
                  ["Country", airport.country],
                  ["Time zone", airport.timezone],
                ].map(([label, value]) => (
                  <div key={label} className="gth-glass min-w-0 rounded-2xl border border-[var(--border)] p-5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-soft)]">{label}</dt>
                    <dd className="mt-2 break-words text-lg font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="plan-journey" className="mt-12">
              <h2 id="plan-journey" className="text-2xl font-bold">Plan your journey through {airport.code}</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  { title: "Flight dates and fares", text: "Use the flight provider search to confirm available routes, final prices and baggage conditions. Airport reference data is not a flight offer.", href: flightHref, Icon: Plane },
                  { title: "Accommodation", text: `Start a hotel booking search for ${airport.city}. Confirm the exact destination and dates with the booking provider.`, href: hotelHref, Icon: Hotel },
                  { title: "Ground transfer", text: "Check pickup location, meeting instructions, luggage policy and the correct airport code before booking transportation.", href: transferHref, Icon: MapPin },
                  { title: "Destination activities", text: `Browse source-backed ${airport.city} tours and check each product with its operator.`, href: tourHref, Icon: Compass },
                  { title: "Stadium tickets & events", text: `Search curated ${airport.city} venue and ticket sources. Results are guides, not guaranteed live events or seats.`, href: ticketsHref, Icon: Ticket },
                ].map(({ title, text, href, Icon }) => (
                  <Link key={href} href={href} className="gth-glass rounded-2xl border border-[var(--border)] p-5">
                    <Icon size={23} aria-hidden="true" /><h3 className="mt-3 text-lg font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">{text}</p>
                    <span className="gold-text mt-4 inline-flex items-center gap-2 text-sm font-semibold">Open service <ArrowRight size={16} aria-hidden="true" /></span>
                  </Link>
                ))}
              </div>
            </section>

            <section aria-labelledby="airport-faq" className="mt-12">
              <h2 id="airport-faq" className="text-2xl font-bold">Common questions</h2>
              <div className="mt-6 space-y-4">
                {questions.map(q=><div key={q.question} className="gth-glass rounded-2xl border border-[var(--border)] p-5">
                  <h3 className="font-semibold">{q.question}</h3><p className="mt-2 text-sm leading-7 text-[var(--text-soft)]">{q.answer}</p>
                </div>)}
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <div className="gth-glass rounded-2xl border border-[var(--border)] p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Clock3 size={20} aria-hidden="true" /> Check before travelling</h2>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-[var(--text-soft)]">
                <li>Confirm the airport code, terminal and departure time.</li>
                <li>Check baggage, check-in, visa and transit requirements with official sources.</li>
                <li>Allow for travel time between the airport and your accommodation.</li>
                <li>Check any restrictions and final payment conditions with the booking provider.</li>
              </ul>
            </div>
            <div className="gth-glass rounded-2xl border border-[var(--border)] p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} aria-hidden="true" /> Reference only</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">
                No live fares or schedules are displayed. Flight availability, provider terms and airport operations can change.
              </p>
            </div>
            {otherAirports.length > 0 && (
              <div className="gth-glass rounded-2xl border border-[var(--border)] p-5">
                <h2 className="text-lg font-bold">Other airports in {airport.country}</h2>
                <div className="mt-4 flex flex-col gap-3">
                  {otherAirports.map(other => (
                    <Link key={other.code} href={`/travel/airports/${other.code.toLowerCase()}`}
                      className="inline-flex items-center justify-between gap-3 text-sm underline">
                      <span>{other.city} ({other.code})</span><ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </article>
    </main>
  );
}
