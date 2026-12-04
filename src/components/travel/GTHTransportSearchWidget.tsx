"use client";

import { useEffect, useState } from "react";
import {usePathname} from "next/navigation";
import { ArrowRight, BusFront, Ship, TrainFront, PlaneTakeoff } from "lucide-react";
import { findBookawayRoute } from "@/lib/travel/bookaway-routes";
import {bookingTabStyle} from "@/lib/ui/booking-tab-style";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";

/**
 * First-party GTH PRO transport search.
 *
 * Deliberately uses native HTML controls and GET navigation rather than
 * an unresponsive, fixed-height, third-party injected search iframe.
 * Origin, destination, departure date, passenger count and transport mode
 * are sent ONCE to a validated server-side route deep-link handoff.
 * No paid API or browser-held affiliate credentials.
 */
export type TransportMode = "bus" | "train" | "ferry" | "flight";

const modes = [
  { mode: "bus" as const, label: "Bus", Icon: BusFront },
  { mode: "train" as const, label: "Train", Icon: TrainFront },
  { mode: "ferry" as const, label: "Ferry", Icon: Ship },
  { mode: "flight" as const, label: "Flight", Icon: PlaneTakeoff },
];

export default function GTHTransportSearchWidget({ mode, flightOnly = false, initialDestination = "" }: { mode: TransportMode; flightOnly?: boolean; initialDestination?: string }) {
  const pathname=usePathname();
  const [activeMode, setActiveMode] = useState<TransportMode>(mode);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(initialDestination);
  const [invalidJourney, setInvalidJourney] = useState(false);
  useEffect(() => { setInvalidJourney(new URLSearchParams(window.location.search).get("search") === "invalid"); }, []);
  // Never guess supplier routes. Only offer an alternate handoff where an
  // independently documented Bookaway route exists for this exact journey.
  const bookawayRoute = findBookawayRoute(activeMode, from, to);
  const localNow = new Date();
  const today = [localNow.getFullYear(),String(localNow.getMonth()+1).padStart(2,"0"),String(localNow.getDate()).padStart(2,"0")].join("-");
  const field =
    "mt-2 block h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)] outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]";
  return (
    <section id="journey-search"
      aria-labelledby="gth-ground-search-heading"
      className="gth-glass mb-8 w-full min-w-0 scroll-mt-24 rounded-2xl border border-[var(--border)] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-soft)]">GTH PRO · Global travel</p>
          <h2 id="gth-ground-search-heading" className="mt-1 text-xl font-bold sm:text-2xl">
            {activeMode === "bus" ? "Search bus journeys" : activeMode === "train" ? "Search global train journeys" : activeMode === "flight" ? "Search flights" : "Search ferry journeys"}
          </h2>
        </div>
        {!flightOnly && <nav aria-label="Choose transport type" className="grid w-full min-w-0 grid-cols-4 gap-1 sm:w-auto sm:gap-2">
          {modes.map(({ mode: item, label, Icon }) => (
            <button key={item} type="button" onClick={() => setActiveMode(item)}
              aria-current={activeMode === item ? "true" : undefined}
              aria-pressed={activeMode === item}
              className={bookingTabStyle(activeMode===item)+" min-w-0 !shrink px-1.5 text-xs sm:px-3 sm:text-sm"}>
              <Icon size={17} aria-hidden="true" />{label}
            </button>
          ))}
        </nav>}
      </div>
      {invalidJourney && <p role="alert" className="mt-3 text-sm text-[var(--text)]">Check your journey details, choose a valid future date, and try again.</p>}
      {activeMode==="flight"?<form method="GET" action="/go/marketplace" className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="mode" value="flights"/><input type="hidden" name="surface" value={pathname?.startsWith("/app")?"app":"web"}/>
        <MarketplacePlaceField name="from" label="From" airport field={field} placeholder="City or airport"/>
        <MarketplacePlaceField name="to" label="To" airport field={field} placeholder={initialDestination||"Destination city or airport"}/>
        <label className="text-sm font-semibold">Departure date<input name="start" type="date" min={today} required className={field}/></label>
        <label className="text-sm font-semibold">Travelers<select name="people" defaultValue="1" className={field}>{Array.from({length:8},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
        <button type="submit" className="gth-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold">Find flights <ArrowRight size={18}/></button>
      </form>:<form method="GET" action="/go/transport/search" className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" autoComplete="on">
        <input type="hidden" name="mode" value={activeMode} />
        <label className="block min-w-0 text-sm font-semibold">
          From
          <input className={field} type="text" name="from" minLength={2} maxLength={80}
            placeholder={activeMode === "ferry" ? "e.g. Phuket" : activeMode === "train" ? "e.g. Bangkok" : "e.g. Mumbai"}
            autoComplete="address-level2" value={from} onChange={(event) => setFrom(event.target.value)} required />
        </label>
        <label className="block min-w-0 text-sm font-semibold">
          To
          <input className={field} type="text" name="to" minLength={2} maxLength={80}
            placeholder={activeMode === "ferry" ? "e.g. Koh Phi Phi" : activeMode === "train" ? "e.g. Chiang Mai" : "e.g. Goa"}
            autoComplete="off" value={to} onChange={(event) => setTo(event.target.value)} required />
        </label>
        <label className="block min-w-0 text-sm font-semibold">
          Departure date
          <input className={field} type="date" name="date" min={today} required />
        </label>
        <label className="block min-w-0 text-sm font-semibold">
          Travelers
          <select className={field} name="people" defaultValue="1" required>
            {Array.from({length:8},(_,i)=>i+1).map(count=>(
              <option value={count} key={count}>{count} {count===1?"traveler":"travelers"}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
          <button type="submit"
            className="gth-btn-gold inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold sm:w-auto sm:min-w-64">
            Find tickets <ArrowRight size={18} aria-hidden="true" />
          </button>
          {bookawayRoute && (
            <button type="submit" formAction="/go/transport/bookaway"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 text-base font-semibold text-[var(--text)] sm:w-auto">
              Check another booking option <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>}
      {activeMode==="flight"?<p className="mt-3 text-xs text-[var(--text-soft)]">Confirm your flight details and final fare with the booking provider. Eligible bookings may earn GTH PRO a commission. <a href="/affiliate-disclosure" className="underline">Details</a>.</p>:<p className="mt-3 text-xs leading-6 text-[var(--text-soft)]">
        Continue to booking options for your journey. Confirm the dates, travelers, departure point and final fare before payment.
        {" "}<span>Powered by 12Go.</span>{" "}GTH PRO may earn a commission on eligible bookings.{" "}
        <a href="/affiliate-disclosure" className="underline underline-offset-2">Details</a>.
      </p>}
      {activeMode!=="flight"&&bookawayRoute && (
        <p className="mt-1 text-xs leading-6 text-[var(--text-soft)]">
          An additional booking option is available. Confirm the journey details and final fare before paying.
        </p>
      )}
    </section>
  );
}
