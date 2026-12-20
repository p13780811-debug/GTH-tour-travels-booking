"use client";

import { useEffect, useRef, useState } from "react";

// Owner-generated public supplier widget; preserve the exact configured
// tracking, currency, stops, display and campaign settings.
export const KIWI_RESULTS_WIDGET_URL = "https://tpwidg.com/content?currency=inr&trs=504342&shmarker=417668.gth_flights_kiwiworld&powered_by=true&locale=en&stops=0&show_header=false&limit=6&primary_color=0c75ff&results_background_color=FFFFFF&form_background_color=FFFFFF&campaign_id=111&promo_id=4478";

type LoadState = "loading" | "rendered" | "failed";

export default function KiwiFlightResults({ returnPath, transportReturnHref }: { returnPath: "/flights" | "/app/flights" | "/transport"; transportReturnHref?: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [attempt, setAttempt] = useState(0);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = host.current;
    if (!mount) return;
    let disposed = false;
    mount.replaceChildren();
    const script = document.createElement("script");
    script.src = KIWI_RESULTS_WIDGET_URL;
    script.async = true;
    script.charset = "utf-8";
    const hasSurface = () => Array.from(mount.querySelectorAll("iframe")).some(frame => {
      const src = frame.getAttribute("src")?.trim();
      return Boolean(src && src !== "about:blank" && !frame.hidden &&
        frame.getAttribute("aria-hidden") !== "true");
    }) || Boolean(mount.querySelector("form input:not([type=hidden]), form select, a[href]"));
    const inspect = () => {
      if (!disposed && hasSurface()) setState("rendered");
    };
    const observer = new MutationObserver(inspect);
    observer.observe(mount, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["src", "href", "hidden", "aria-hidden"] });
    const timeout = window.setTimeout(() => {
      if (!disposed) setState(hasSurface() ? "rendered" : "failed");
    }, 15000);
    script.onload = inspect;
    script.onerror = () => {
      if (!disposed && !hasSurface()) setState("failed");
    };
    mount.appendChild(script);
    inspect();
    return () => {
      disposed = true;
      observer.disconnect();
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      mount.replaceChildren();
    };
  }, [attempt]);

  return (
    <section id="additional-flight-search" aria-labelledby="additional-flight-heading"
      className="mt-4 w-full min-w-0 scroll-mt-24 rounded-2xl max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 border border-[var(--border)] bg-[var(--card)] p-3 sm:p-5">
      <h2 id="additional-flight-heading" className="text-xl font-semibold">Explore more flight options</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">
        Explore supplier-provided flight options and confirm the itinerary, currency, baggage and final fare with the booking provider.
        This search uses its own selection and configured INR display.
      </p>
      <a href={returnPath === "/transport" ? (transportReturnHref ?? "/transport?mode=flight#transport-workspace") : returnPath + "#flight-search"} className="gth-btn mt-3 inline-flex items-center">Return to main flight search</a>
      {state === "loading" && <p role="status" className="mt-3 text-sm text-[var(--text-soft)]">Loading additional flight options…</p>}
      {state === "failed" && <div className="mt-3">
        <p role="alert" className="text-sm text-[var(--text-soft)]">The additional search could not display. Retry or return to the main flight search.</p>
        <button type="button" className="gth-btn-gold mt-3" onClick={() => { setState("loading"); setAttempt(value => value + 1); }}>Retry search</button>
      </div>}
      <div key={attempt} ref={host} aria-label="Additional supplier flight search" className="mt-4 min-h-24 min-w-0 max-w-full md:overflow-x-auto scrollbar-hide max-md:mx-[calc(50%_-_50vw)] max-md:w-screen max-md:max-w-none max-md:overflow-visible max-md:[&>*]:max-w-full max-md:[&_iframe]:block max-md:[&_iframe]:w-full max-md:[&_iframe]:border-0 [&_iframe]:max-w-full" />
    </section>
  );
}
