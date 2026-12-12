"use client";
import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CarFront, MapPin } from "lucide-react";

// Public Travelpayouts tracking IDs and widget configurations supplied for GTH PRO.
// These are referral identifiers, not privileged API keys.
// Do not build script URLs from visitor input.
const widgets = {
  airport: {
    title: "GTH Mobility · Airport Transfers",
    description: "Search GTH Mobility airport pickup and drop-off options using the connected supplier widget. Confirm geographic coverage and pickup details with the provider.",
    src: "https://tpwidg.com/content?trs=504342&shmarker=417668.gth_transfers_intui&locale=en&header=Worldwide%20Airport%20%26%20Private%20Transfers&powered_by=true&color_scheme=basic&b_counter=false&b_benefit=false&b_descr=false&b_about=false&b_map=false&b_reviews=false&b_breadcrumbs=false&b_poweredby=false&b_numbers=false&b_trustpilot=false&b_assortment=false&b_reliable=false&b_extended=false&b_how=false&b_faq=false&b_why=false&b_easybook=false&campaign_id=22&promo_id=1504",
  },
  options: {
    title: "GTH Mobility · Private Transfer Options",
    description: "Review GTH Mobility private-transfer search options. Quoted prices, coverage and booking conditions are supplied by the selected provider.",
    src: "https://tpwidg.com/content?currency=USD&trs=504342&shmarker=417668.gth_transfers_kiwitaxi&locale=en&powered_by=true&disable_currency_selector=false&hide_form_extras=false&hide_external_links=false&campaign_id=1&promo_id=3879",
  },
  additional: {
    title: "More travel services",
    description: "Additional GTH Mobility provider widget; its services have not been independently verified. Use only after checking the displayed supplier.",
    src: "https://tpwidg.com/content?trs=504342&shmarker=417668&locale=en&show_header=true&powered_by=true&campaign_id=627&promo_id=8951",
  },
  compact: {
    title: "GTH Mobility · Quick airport transfer search",
    description: "Choose pickup, drop-off, arrival date and passengers in the compact provider search.",
    src: "https://tpwidg.com/content?trs=504342&shmarker=417668.gth_transfers_intui&locale=en&powered_by=true&border_radius=6&plain=true&color_background=%23f7f7f7&color_button=%231864e7&promo_id=4674&campaign_id=22",
  },
} as const;

type WidgetType = keyof typeof widgets;
type LoadState = "loading" | "loaded" | "error";

export default function TransferProviderWidgets({initialWidget,dedicated=false}:{initialWidget?:WidgetType;dedicated?:boolean} = {}) {
  const [active, setActive] = useState<WidgetType>("options");
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const host = useRef<HTMLDivElement>(null);
  const activeRef = useRef<WidgetType>("options");
  useEffect(()=>{if(initialWidget&&initialWidget!==activeRef.current){activeRef.current=initialWidget;setActive(initialWidget);setLoadState("loading");}},[initialWidget]);

  // Editorial partner cards can deep-link to a particular existing widget
  // tab without creating a new supplier integration or changing script IDs.
  useEffect(() => {
    function syncHash() {
      const selected = window.location.hash.replace("#transfer-widget-", "");
      if ((selected === "options" || selected === "airport" || selected === "additional" || selected === "compact") && selected !== activeRef.current) {
        activeRef.current = selected;
        setLoadState("loading");
        setActive(selected);
      }
    }
    syncHash();
    window.addEventListener("hashchange", syncHash);
    function handleAnchorClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a[href^="#transfer-widget-"]');
      if (!link) return;
      const type = link.getAttribute("href")?.replace("#transfer-widget-", "");
      if ((type === "options" || type === "airport" || type === "additional" || type === "compact") && type !== activeRef.current) {
        activeRef.current = type;
        setLoadState("loading");
        setActive(type);
      }
    }
    document.addEventListener("click", handleAnchorClick);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      document.removeEventListener("click", handleAnchorClick);
    };
  }, []);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;

    // tpwidg scripts render beside their own script tag. Mount in the
    // selected panel, rather than in Next's document head or all site pages.
    mount.replaceChildren();
    const script = document.createElement("script");
    script.src = widgets[active].src;
    script.async = true;
    script.charset = "utf-8";
    // Loading a script is not proof that its form appeared. Detect the actual
    // supplier content and surface alternatives instead of an endless spinner.
    let disposed = false;
    let timeout: number | undefined;
    const current = () => !disposed && host.current === mount && activeRef.current === active;
    const hasSupplierContent = () => [...mount.children].some(node => node !== script);
    const inspect = () => {
      if (current() && hasSupplierContent()) setLoadState("loaded");
    };
    const observer = new MutationObserver(inspect);
    observer.observe(mount, { childList: true, subtree: true });
    script.onload = inspect;
    script.onerror = () => {
      if (current()) setLoadState("error");
    };

    // A client-only lazy mount may replay effects in React Strict Mode.
    // Defer the insertion until synchronous setup/cleanup has settled so a
    // discarded effect cannot start a supplier request against a stale host.
    queueMicrotask(() => {
      if (!current()) return;
      timeout = window.setTimeout(() => {
        if (current() && !hasSupplierContent()) setLoadState("error");
      }, 15000);
      mount.appendChild(script);
    });

    return () => {
      disposed = true;
      if (timeout !== undefined) window.clearTimeout(timeout);
      observer.disconnect();
      script.onload = null;
      script.onerror = null;
      mount.replaceChildren();
    };
  }, [active]);

  function select(type: WidgetType) {
    if (type === active) return;
    activeRef.current = type;
    setLoadState("loading");
    setActive(type);
  }

  return (
    <section aria-labelledby="transfer-provider-heading" className={"gth-glass max-md:overflow-visible! max-md:bg-none! max-md:shadow-none! max-md:before:hidden mb-8 w-full min-w-0 scroll-mt-24 rounded-2xl max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 border border-[var(--border)] p-4 sm:p-6 "+(dedicated?"overflow-visible":"overflow-hidden")}>
      <span id="transfer-widget-options" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <span id="transfer-widget-airport" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <span id="transfer-widget-additional" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <span id="transfer-widget-compact" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <div className="flex flex-wrap items-center gap-3">
        <span className="hidden sm:inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <CarFront size={21} aria-hidden="true" />
        </span>
        <div>
          <p className="hidden sm:block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-soft)]">GTH PRO · Supplier-powered transfer search</p>
          <h2 id="transfer-provider-heading" className="mt-1 text-xl font-bold sm:text-2xl">Search transfer options</h2>
        </div>
      </div>


      <div role="group" aria-label="Transfer search view" className="mt-5 flex flex-wrap gap-2">
        <button type="button" aria-pressed={active === "airport"} onClick={() => select("airport")}
          className={active === "airport"
            ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold"}>
          <MapPin size={16} aria-hidden="true" /> Airport pickups
        </button>
        <button type="button" aria-pressed={active === "options"} onClick={() => select("options")}
          className={active === "options"
            ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold"}>
          <CarFront size={16} aria-hidden="true" /> Private transfers
        </button>
        <button type="button" aria-pressed={active === "compact"} onClick={() => select("compact")}
          className={active === "compact"
            ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold"}>
          <MapPin size={16} aria-hidden="true" /> Quick transfer search
        </button>
        <button type="button" aria-pressed={active === "additional"} onClick={() => select("additional")}
          className={active === "additional"
            ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold"}>
          <ArrowUpRight size={16} aria-hidden="true" /> Other partner widget
        </button>
      </div>

      <div className="mt-5 w-full min-w-0 rounded-xl max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 border border-[var(--border)] bg-[var(--card)] p-3 sm:p-5">
        <h3 className="font-semibold">{widgets[active].title}</h3>
        <p className="mt-2 text-xs leading-6 text-[var(--text-soft)]">
          Choose pickup, drop-off and passengers in the supplier form. Confirm the travel date and time before payment.
          Partner booking, payment and support remain on the supplier side.
        </p>

        {loadState === "loading" && <p role="status" className="mt-4 text-sm text-[var(--text-soft)]">Loading transfer search…</p>}
        {loadState === "error" && (
          <p role="alert" className="mt-4 text-sm text-[var(--text-soft)]">
            The search form could not display. Try another search option or continue to a listed booking service below.
          </p>
        )}
        <div key={active} ref={host} aria-label={widgets[active].title} className={"mx-auto mt-4 w-full min-w-0 max-w-full max-md:mx-[calc(50%_-_50vw)] max-md:w-screen max-md:max-w-none max-md:overflow-visible max-md:[&>*]:max-w-full max-md:[&_iframe]:block max-md:[&_iframe]:w-full max-md:[&_iframe]:border-0 [&_iframe]:max-w-full [&_iframe]:w-full "+(dedicated?"overflow-visible":"md:overflow-x-auto")} />
        {active === "airport" && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
            <p className="min-w-0 flex-1 text-xs leading-5 text-[var(--text-soft)]">
              intui.travel may block embedded booking on some browsers. If the supplier panel is blank,
              compare GTH Mobility transfer options or continue through a direct supplier booking handoff.
            </p>
            <button type="button" onClick={() => select("options")}
              className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--text)]">
              Try another search
            </button>
            <a href={approvedDiscoveryHref("https://tpo.lv/GFuzmgYk")} target="_blank" rel="noopener noreferrer sponsored"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--gold)]">
              Explore pickup services <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

        <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">{widgets[active].description}</p>

      <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-6 text-[var(--text-soft)]">
          <span data-nosnippet="">Affiliate disclosure: GTH PRO may earn a commission when you book through a partner.
          Your booking and support agreement is with that partner.</span>
        </p>
        <a href={approvedDiscoveryHref("https://tpo.lv/GFuzmgYk")} target="_blank" rel="noopener noreferrer sponsored"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold">
          Explore pickup services <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a href={approvedDiscoveryHref("https://gettransfer.tpo.lv/jpv6nsqO")} target="_blank" rel="noopener noreferrer sponsored"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold">
          Compare more rides <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="mt-4 text-sm leading-7 text-[var(--text-soft)]">
        Search using GTH Mobility provider-operated transfer widgets. Supplier results, locations, prices, availability,
        payments and confirmations are handled by the external provider, not by GTH PRO.
      </p>
    </section>
  );
}
