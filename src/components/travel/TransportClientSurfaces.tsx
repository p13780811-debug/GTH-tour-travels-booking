"use client";

import dynamic from "next/dynamic";

/**
 * These interactive surfaces are shared across the standalone and unified
 * transport routes. Supplier scripts and browser form state do not belong
 * in server-rendered HTML. Keep the existing implementations and contracts
 * intact; only the selected surface initializes in the browser.
 */
export const TransferProviderWidgets = dynamic(() => import("./TransferProviderWidgets"), {
  ssr: false,
  loading: () => <div id="transfer-provider-heading" className="min-h-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4" role="status">Preparing transfer search…</div>,
});

export const TravelpayoutsCarWidget = dynamic(() => import("./TravelpayoutsCarWidget"), {
  ssr: false,
  loading: () => <div id="car-rental-offers" className="min-h-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4" role="status">Preparing car rental search…</div>,
});

export const KiwiFlightResults = dynamic(() => import("../flights/KiwiFlightResults"), {
  ssr: false,
  loading: () => <div id="additional-flight-search" className="min-h-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4" role="status">Preparing flight options…</div>,
});

export const FlagshipTransportConsole = dynamic(() => import("./FlagshipTransportConsole"), {
  ssr: false,
  loading: () => <section id="journey-search" className="min-h-24 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4" aria-label="Journey search" role="status">Preparing journey search…</section>,
});

export const TransportJourneyFields = dynamic(() => import("./TransportJourneyFields"), {
  ssr: false,
  loading: () => <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4" role="status">Preparing shared journey…</div>,
});

export const TransportMarketplaceLanding = dynamic(() => import("./TransportMarketplaceLanding"), {
 ssr:false,
 loading:()=> <div className="mx-auto w-full max-w-7xl p-4" role="status">Preparing transport marketplace…</div>,
});

export const ConnectedGroundWorkspace=dynamic(()=>import("./ConnectedGroundWorkspace"),{ssr:false,loading:()=> <section id="journey-search" role="status" className="p-4">Preparing journey search…</section>});
