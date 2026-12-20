"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Copy, Tag } from "lucide-react";
import { fallbackDeals, interleaveDeals, type DealCard } from "@/lib/travel/deals-catalog";
import TripAffiliateWidgets from "@/components/travel/TripAffiliateWidgets";

const initial=interleaveDeals(fallbackDeals());
export default function MarketplaceDeals({ wall = false }: { wall?: boolean }) {
  const [offers, setOffers] = useState<DealCard[]>(initial);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/deals", { credentials: "omit", signal: abort.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (Array.isArray(data?.offers) && data.offers.length) setOffers(data.offers.filter((offer: DealCard) => !offer.expiresAt || Date.parse(offer.expiresAt) > Date.now()));
      })
      .catch(() => {});
    return () => abort.abort();
  }, []);

  async function copy(offer: DealCard) {
    if (!offer.code || !offer.expiresAt || Date.parse(offer.expiresAt) <= Date.now()) {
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
      className={wall ? "mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "flex snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-2"}>
      {offers.filter(offer=>offer.kind==="promo_code"&&offer.code&&offer.expiresAt&&Date.parse(offer.expiresAt)>Date.now()).map(offer => <article key={offer.id} className={"gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 " + (wall ? "" : "w-[76vw] max-w-80 shrink-0 snap-start")}>
        <p className="text-sm font-semibold text-[var(--gold)]">{offer.partner} · Promo code</p>
        <h3 className="font-bold">{offer.title}</h3>
        <p className="mt-1 text-xs text-[var(--text-soft)]">{offer.description}</p>
        <code className="mt-2 block text-xs font-semibold">{offer.code}</code>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copy(offer)} className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm"><Copy size={15} aria-hidden="true" />Copy code</button>
          <a href={offer.href} rel="sponsored noreferrer" className="gth-btn-gold inline-flex min-h-11 items-center rounded-lg px-3 text-sm">Book now</a>
        </div>
      </article>)}
      {offers.filter(item=>item.kind==="partner_search").map(item => <a key={item.id} href={item.href} rel="sponsored noreferrer"
        className={"gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 " + (wall ? "" : "w-[71vw] max-w-72 shrink-0 snap-start")}>
        <span className="flex items-center justify-between"><Tag size={19} className="text-[var(--gold)]" aria-hidden="true" /><ArrowUpRight size={16} aria-hidden="true" /></span>
        <h3 className="mt-2 font-bold">{item.title}</h3><p className="mt-1 text-xs text-[var(--text-soft)]">{item.description}</p>
      </a>)}
    </div>
    <TripAffiliateWidgets tools={wall}/>
    <p role="status" className="sr-only">{message}</p>
  </section>;
}
