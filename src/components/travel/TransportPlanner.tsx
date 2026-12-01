"use client";
import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory";

import { useState, type FormEvent } from "react";
import { ArrowRightLeft, ArrowUpRight } from "lucide-react";
import {contextualGroundBookingHref} from "@/lib/router/deepLinkFactory";

type Mode = "bus" | "train" | "transfer";
const providers: Record<Mode, { label: string; url: string }> = {
  bus: { label: "GTH PRO Booking", url: "/go/transport" },
  train: { label: "GTH PRO Booking", url: "/go/transport" },
  transfer: { label: "Welcome Pickups", url: approvedDiscoveryHref("https://tpo.lv/GFuzmgYk") },
};
const labels: Record<Mode, { origin: string; destination: string; date: string }> = {
  bus: { origin: "Departure city", destination: "Arrival city", date: "Journey date" },
  train: { origin: "Departure station or city", destination: "Arrival station or city", date: "Journey date" },
  transfer: { origin: "Pickup airport or location", destination: "Drop-off destination", date: "Pickup date" },
};

function todayLocal(): string {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

export default function TransportPlanner({ mode, initialFrom = "", initialTo = "" }: { mode: Mode; initialFrom?: string; initialTo?: string }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [travellers, setTravellers] = useState(1);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const provider = providers[mode];
  const field = labels[mode];

  function invalidate() {
    setReady(false);
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const origin = from.trim();
    const destination = to.trim();
    const parsed = new Date(date + "T12:00:00");
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
      && !Number.isNaN(parsed.getTime())
      && [parsed.getFullYear(), String(parsed.getMonth() + 1).padStart(2, "0"), String(parsed.getDate()).padStart(2, "0")].join("-") === date;
    if (origin.length < 2 || destination.length < 2 || origin.length > 100 || destination.length > 100) {
      setError("Enter valid departure and arrival locations (2–100 characters each).");
    } else if (origin.toLocaleLowerCase() === destination.toLocaleLowerCase()) {
      setError("Departure and arrival locations must be different.");
    } else if (!validDate || date < todayLocal()) {
      setError("Choose a valid date that is today or later.");
    } else if (!Number.isInteger(travellers) || travellers < 1 || travellers > 8) {
      setError("Choose 1–8 travellers.");
    } else if (mode === "transfer" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime)) {
      setError("Select a valid local pickup time.");
    } else {
      setError("");
      if (mode === "bus" || mode === "train") {
        // A real user gesture opens the approved GTH PRO booking gateway immediately.
        // Do not fabricate supplier route/departure IDs or silently forward PII.
        const href=contextualGroundBookingHref({mode,from:origin,to:destination,date,people:travellers});
        if(!href){setError("Choose a supported city route and departure date.");return;}
        window.location.assign(href);
        return;
      }
      setReady(true);
      return;
    }
    setReady(false);
  }

  return (
    <div id="journey-planner" className={mode === "transfer"
      ? "gth-glass mb-12 scroll-mt-24 rounded-2xl border border-[var(--border)] p-5 md:p-7"
      : "gth-glass mb-12 w-full min-w-0 scroll-mt-24 overflow-hidden rounded-2xl border border-[var(--border)] p-4 sm:p-6"}>
      <h2 className="text-xl font-bold">Plan your route</h2>
      <p className="mt-2 text-xs leading-5 sm:text-sm sm:leading-6 text-[var(--text-soft)]">
        {mode === "transfer"
          ? "Prepare your journey here, then check current schedules, prices, availability and payment terms directly with the provider. This is not a live availability search or a reservation."
          : "Plan your route with GTH PRO. Search opens the booking platform for supported journeys, prices and availability. Your route and date stay selected; confirm supplier availability and final itinerary before booking."}
      </p>
      <form onSubmit={submit} className={mode === "transfer"
        ? "mt-3 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4"
        : "mt-4 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"}>
        <label className={mode === "transfer" ? "block text-sm font-semibold" : "block min-w-0 text-sm font-semibold"}>
          {field.origin}
          <input name="origin" type="text" required minLength={2} maxLength={100} autoComplete="off"
            value={from} onChange={(e) => { setFrom(e.target.value); invalidate(); }}
            className={mode === "transfer" ? "mt-2 min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]" : "mt-2 h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"}
            placeholder={mode === "transfer" ? "Airport, terminal or address" : "Departure location"} />
        </label>
        <label className={mode === "transfer" ? "block text-sm font-semibold" : "block min-w-0 text-sm font-semibold"}>
          {field.destination}
          <input name="destination" type="text" required minLength={2} maxLength={100} autoComplete="off"
            value={to} onChange={(e) => { setTo(e.target.value); invalidate(); }}
            className={mode === "transfer" ? "mt-2 min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]" : "mt-2 h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"}
            placeholder="Arrival location" />
        </label>
        <label className={mode === "transfer" ? "block text-sm font-semibold" : "block min-w-0 text-sm font-semibold"}>
          {field.date}
          <input name="date" type="date" required value={date} onChange={(e) => { setDate(e.target.value); invalidate(); }}
            className={mode === "transfer" ? "mt-2 min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]" : "mt-2 h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"} />
        </label>
        <label className={mode === "transfer" ? "block text-sm font-semibold" : "block min-w-0 text-sm font-semibold"}>
          Travellers
          <input name="travellers" type="number" min={1} max={8} step={1} required value={travellers}
            onChange={(e) => { setTravellers(e.target.valueAsNumber); invalidate(); }}
            className={mode === "transfer" ? "mt-2 min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]" : "mt-2 h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"} />
        </label>
        {mode === "transfer" && (
          <label className="block text-sm font-semibold sm:col-span-2">
            Pickup time (destination local time)
            <input name="time" type="time" required value={pickupTime}
              onChange={(e) => { setPickupTime(e.target.value); invalidate(); }}
              className={mode === "transfer" ? "mt-2 min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]" : "mt-2 h-12 w-full min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"} />
          </label>
        )}
        <div className={mode === "transfer"
          ? "grid grid-cols-2 items-center gap-2 col-span-2"
          : "col-span-1 grid min-w-0 grid-cols-1 items-center gap-2 sm:col-span-2 sm:ml-auto sm:w-auto sm:grid-cols-[minmax(0,10rem)_minmax(0,17rem)] lg:col-span-4"}>
          <button type="button" onClick={() => { setFrom(to); setTo(from); invalidate(); }}
            className={mode === "transfer"
              ? "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-2 text-xs sm:px-4 sm:text-sm"
              : "inline-flex min-h-11 w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 text-sm sm:px-4"}>
            <ArrowRightLeft size={17} /> Swap route
          </button>
          <button type="submit" className={mode === "transfer"
              ? "gth-btn-gold min-h-11 rounded-xl px-2 text-xs sm:px-6 sm:text-sm font-bold"
              : "gth-btn-gold min-h-11 w-full min-w-0 rounded-xl px-3 text-sm font-bold sm:px-6"}>
            {mode === "bus" ? "Search bus journeys" : mode === "train" ? "Search train journeys" : "Review journey"}
          </button>
        </div>
      </form>
      {error && <p role="alert" className="mt-4 text-sm font-semibold">{error}</p>}
      {ready && (
        <section aria-label="Journey review" className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h3 className="font-bold">Journey summary — not booked</h3>
          <p className="mt-3 break-words text-sm leading-7">{from.trim()} → {to.trim()}<br />
            {date} · {travellers} {travellers === 1 ? "traveller" : "travellers"}
            {mode === "transfer" && pickupTime ? " · Pickup " + pickupTime : ""}
          </p>
          <p className="mt-3 text-sm leading-6 text-[var(--text-soft)]">
            This information stays on this page and is not sent to the provider. Enter your route and date again on {provider.label}, then review its actual terms before paying.
          </p>
          <a href={provider.url} target="_blank" rel={mode === "transfer" ? "noopener noreferrer sponsored" : "noopener noreferrer"}
            className="gth-btn-gold mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold">
            Continue journey planning <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </section>
      )}
    </div>
  );
}
