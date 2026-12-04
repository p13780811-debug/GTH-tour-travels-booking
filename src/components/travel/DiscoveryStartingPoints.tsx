import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

/** Useful in the first streamed response, before slow catalog sources resolve.
 * These are editorial starting points, not query results or live inventory. */
export default function DiscoveryStartingPoints({kind}:{kind:"destinations"|"guides"}) {
  const destinations = kind === "destinations";
  const startingPoints = destinations
    ? [
      { name: "Mumbai", description: "Waterfront walks, heritage and local transport.", href: "/destinations/mumbai?country=India" },
      { name: "Paris", description: "Browse museums, neighbourhoods and the Seine.", href: "/destinations/paris?country=France" },
      { name: "Dubai", description: "Explore the Creek, Downtown and desert trips.", href: "/destinations/dubai?country=United+Arab+Emirates" },
    ] : [
      { name: "Mumbai", description: "Plan around waterfront districts and realistic travel times.", href: "/guides/mumbai" },
      { name: "Paris", description: "Group museums and walks by neighbourhood.", href: "/guides/paris" },
      { name: "Goa", description: "Choose a coastal base and check seasonal access.", href: "/guides/goa" },
    ];
  return <main className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" data-travel-hero="true">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-soft)]">GTH PRO · Travel discovery</p>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{destinations
        ? "Find your next destination. Know where to start."
        : "Plan better with practical travel guides"}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-soft)]">{destinations
        ? "Explore cities with country and region context, then find their guides and travel options."
        : "Read practical itineraries and booking checklists before choosing flights, stays or experiences."}</p>
      {destinations && <form role="search" action="/destinations/search" method="get" className="mt-5 flex max-w-xl flex-wrap gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search worldwide destinations</span>
          <input type="search" name="search" required maxLength={70} placeholder="City or country" className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm"/>
        </label>
        <button className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm" type="submit"><Search size={16} aria-hidden="true"/> Search</button>
      </form>}
      <h2 className="mt-7 text-xl font-semibold">Start with a city guide</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {startingPoints.map(item=><li key={item.href}>
          <Link href={item.href} prefetch={false} className="gth-glass block h-full rounded-xl border border-[var(--border)] p-4">
            <strong className="flex items-center gap-2">{item.name} <ArrowRight size={15} aria-hidden="true"/></strong>
            <span className="mt-2 block text-sm text-[var(--text-soft)]">{item.description}</span>
          </Link>
        </li>)}
      </ul>
      <p role="status" className="mt-5 text-xs text-[var(--text-soft)]">{destinations ? "The worldwide directory is loading." : "More guide collections are loading."}</p>
    </section>
  </main>;
}
