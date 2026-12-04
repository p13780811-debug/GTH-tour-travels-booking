import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { FlightDestination } from "@/data/flight/destinations";

export default function PopularDestinations({
  destinations = [],
  origin = "CCU",
  mediaUrls,
}: {
  destinations?: FlightDestination[];
  origin?: string;
  mediaUrls?:Readonly<Record<string,string|null>>;
}) {
  if (!destinations.length) return null;
  const originCode = /^[A-Z]{3}$/.test(origin) ? origin : "CCU";

  return (
    <section aria-label="Explore flight destinations" className="mt-14">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold md:text-2xl">Popular places to explore</h2>
          <p className="mt-1 text-sm text-[var(--text-soft)]">Get inspired, choose your dates and explore provider flight search.</p>
        </div>
        <Link href="/destinations" className="text-sm font-semibold underline">All destinations</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {destinations.map((destination) => {
          const query = new URLSearchParams({ origin: originCode, destination: destination.destination });
          const image=mediaUrls?mediaUrls[destination.destination]??null:destination.image;
          return (
            <Link
              key={destination.destination}
              href={`/flights?${query.toString()}`}
              aria-label={`Search flights from ${originCode} to ${destination.name}`}
              className="gth-glass group min-w-0 overflow-hidden rounded-2xl border border-[var(--border)]"
            >
              {image&&<div className="relative aspect-[4/3] overflow-hidden">
                <Image src={image} alt={destination.name} fill sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 16vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>}
              <div className="p-3">
                <p className="flex items-center justify-between gap-1 text-sm font-semibold">
                  {destination.name}<ArrowUpRight size={16} aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-[var(--text-soft)]">{destination.description}</p>
                <p className="mt-2 text-xs text-[var(--text-soft)]">{originCode} → {destination.destination}</p>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-[var(--text-soft)]">These are inspiration routes, not priced offers. Select airports and dates in the flight provider widget after opening the route.</p>
    </section>
  );
}
