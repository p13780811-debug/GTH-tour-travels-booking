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
    src: "https://tpwidg.com/content?trs=504342&shmarker=417668&locale=en&header=Airport%20transfers%20executed%20by%20local%20Professional%20companies&powered_by=true&color_scheme=bg&b_counter=true&b_benefit=true&b_descr=true&b_about=true&b_map=true&b_reviews=true&b_breadcrumbs=true&b_poweredby=true&b_numbers=true&b_trustpilot=true&b_assortment=true&b_reliable=true&b_extended=true&b_how=true&b_faq=true&b_why=true&b_easybook=true&campaign_id=22&promo_id=1504",
  },
  options: {
    title: "GTH Mobility · Private Transfer Options",
    description: "Review GTH Mobility private-transfer search options. Quoted prices, coverage and booking conditions are supplied by the selected provider.",
    src: "https://tpwidg.com/content?currency=USD&trs=504342&shmarker=417668&locale=en&powered_by=true&transfer_options_limit=10&transfer_options=MCR&disable_currency_selector=true&hide_form_extras=true&hide_external_links=true&campaign_id=1&promo_id=3879",
  },
  additional: {
    title: "More travel services",
    description: "Additional GTH Mobility provider widget; its services have not been independently verified. Use only after checking the displayed supplier.",
    src: "https://tpwidg.com/content?trs=504342&shmarker=417668&locale=en&show_header=true&powered_by=true&campaign_id=627&promo_id=8951",
  },
} as const;

type WidgetType = keyof typeof widgets;
type LoadState = "loading" | "loaded" | "error";

export default function TransferProviderWidgets() {
  const [active, setActive] = useState<WidgetType>("options");
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const host = useRef<HTMLDivElement>(null);
  const activeRef = useRef<WidgetType>("options");

  // Editorial partner cards can deep-link to a particular existing widget
  // tab without creating a new supplier integration or changing script IDs.
  useEffect(() => {
    function syncHash() {
      const selected = window.location.hash.replace("#transfer-widget-", "");
      if ((selected === "options" || selected === "airport" || selected === "additional") && selected !== activeRef.current) {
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
      if ((type === "options" || type === "airport" || type === "additional") && type !== activeRef.current) {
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
    const hasSupplierContent = () => [...mount.children].some(node => node !== script);
    const observer = new MutationObserver(() => {
      if (hasSupplierContent()) setLoadState("loaded");
    });
    observer.observe(mount, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => {
      if (!hasSupplierContent()) setLoadState("error");
    }, 15000);
    script.onload = () => {
      if (hasSupplierContent()) setLoadState("loaded");
    };
    script.onerror = () => setLoadState("error");
    mount.appendChild(script);

    return () => {
      window.clearTimeout(timeout);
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
    <section aria-labelledby="transfer-provider-heading" className="gth-glass mb-8 w-full min-w-0 scroll-mt-24 overflow-hidden rounded-2xl border border-[var(--border)] p-4 sm:p-6">
      <span id="transfer-widget-options" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <span id="transfer-widget-airport" aria-hidden="true" className="block h-0 scroll-mt-24" />
      <span id="transfer-widget-additional" aria-hidden="true" className="block h-0 scroll-mt-24" />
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
        <button type="button" aria-pressed={active === "additional"} onClick={() => select("additional")}
          className={active === "additional"
            ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold"}>
          <ArrowUpRight size={16} aria-hidden="true" /> Other partner widget
        </button>
      </div>

      <div className="mt-5 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 sm:p-5">
        <h3 className="font-semibold">{widgets[active].title}</h3>
        <p className="mt-2 text-xs leading-6 text-[var(--text-soft)]">
          Complete pickup, drop-off, date and passengers inside this supplier form.
          Partner booking, payment and support remain on the supplier side.
        </p>

        {loadState === "loading" && <p role="status" className="mt-4 text-sm text-[var(--text-soft)]">Loading transfer search…</p>}
        {loadState === "error" && (
          <p role="alert" className="mt-4 text-sm text-[var(--text-soft)]">
            The search form could not display. Try another search option or continue to a listed booking service below.
          </p>
        )}
        <div ref={host} aria-label={widgets[active].title} className="mx-auto mt-4 w-full min-w-0 max-w-full overflow-x-auto [&_iframe]:max-w-full [&_iframe]:w-full" />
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
          Affiliate disclosure: GTH PRO may earn a commission when you book through a partner.
          Your booking and support agreement is with that partner.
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
