"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Copy, Tag } from "lucide-react";
import { findFlightPartner } from "@/lib/flights/partners";

type Offer = { id: string; title: string; code: string; discountLabel: string; conditions: string; expiresAtUtc: string; href: string };

const partnerLinks = [
  { title: "Klook experiences", detail: "Check current partner promotions", href: "/api/travel/klook-deals" },
  { title: "Nuitee hotel stays", detail: "Check rates for your dates", href: "/app/hotels" },
  { title: "12Go transport", detail: "Compare rail, bus and ferry routes", href: "/go/transport" },
  { title: "Aviasales flights", detail: "Compare flight options", href: findFlightPartner("aviasales")!.destination },
  { title: "Welcome Pickups", detail: "Check airport transfers", href: findFlightPartner("welcome")!.destination },
  { title: "GetYourGuide experiences", detail: "Explore guided tours", href: "/tours" },
];

export default function MarketplaceDeals({ wall = false }: { wall?: boolean }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/deals", { credentials: "omit", signal: abort.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (Array.isArray(data?.offers)) setOffers(data.offers.filter((offer: Offer) => Date.parse(offer.expiresAtUtc) > Date.now()));
      })
      .catch(() => {});
    return () => abort.abort();
  }, []);

  async function copy(offer: Offer) {
    if (Date.parse(offer.expiresAtUtc) <= Date.now()) {
      setOffers(previous => previous.filter(item => item.id !== offer.id));
      setMessage("This code has expired.");
      return;
    }
    try { await navigator.clipboard.writeText(offer.code); setMessage("Code copied."); }
    catch { setMessage("Copy the code shown on the card."); }
  }

  return <section id="marketplace-deals" aria-labelledby="marketplace-deals-title" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-5 pt-2 text-[var(--text)] sm:px-6">
    <div className="flex items-center justify-between gap-2">
      <h2 id="marketplace-deals-title" className="text-xl font-bold">Deals &amp; offers</h2>
      {!wall && <Link href="/travel/deals" className="inline-flex min-h-11 items-center text-sm font-semibold underline">See all deals</Link>}
    </div>
    <div tabIndex={0} role="region" aria-label="Browse partner offers"
      className={wall ? "mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2"}>
      {offers.map(offer => <article key={offer.id} className={"gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 " + (wall ? "" : "w-[76vw] max-w-80 shrink-0 snap-start")}>
        <p className="text-sm font-semibold text-[var(--gold)]">{offer.discountLabel}</p>
        <h3 className="font-bold">{offer.title}</h3>
        <p className="mt-1 text-xs text-[var(--text-soft)]">{offer.conditions}</p>
        <code className="mt-2 block text-xs font-semibold">{offer.code}</code>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copy(offer)} className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm"><Copy size={15} aria-hidden="true" />Copy code</button>
          <a href={offer.href} rel="sponsored noreferrer" className="gth-btn-gold inline-flex min-h-11 items-center rounded-lg px-3 text-sm">Book now</a>
        </div>
      </article>)}
      {partnerLinks.map(item => <a key={item.title} href={item.href} rel="sponsored noreferrer"
        className={"gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 " + (wall ? "" : "w-[71vw] max-w-72 shrink-0 snap-start")}>
        <span className="flex items-center justify-between"><Tag size={19} className="text-[var(--gold)]" aria-hidden="true" /><ArrowUpRight size={16} aria-hidden="true" /></span>
        <h3 className="mt-2 font-bold">{item.title}</h3><p className="mt-1 text-xs text-[var(--text-soft)]">{item.detail}</p>
      </a>)}
    </div>
    <p role="status" className="sr-only">{message}</p>
  </section>;
}
