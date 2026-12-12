"use client";
import {approvedDiscoveryHref} from "@/lib/router/deepLinkFactory";

import { useEffect, useRef, useState } from "react";
import { CarFront, ExternalLink, ShieldCheck } from "lucide-react";

// Publisher-provided public affiliate widget parameters. Never append visitor
// input to third-party script URLs or place privileged tokens in browser code.
export const CAR_WIDGET_URL = "https://tpwidg.com/content?trs=504342&shmarker=417668.gth_car_rent&locale=en&country=14&city=76611&powered_by=true&campaign_id=87&promo_id=2466";
export const QEEQ_WIDGET_URL = "https://tpwidg.com/content?trs=504342&shmarker=417668&locale=en&powered_by=true&campaign_id=172&promo_id=4850";

// Add future approved supplier widgets here, never from visitor-supplied URLs.
// Keep reviewed campaign parameters and each supplier capability explicit.
const suppliers = {
  qeeq: {
    label: "Worldwide car search",
    title: "QEEQ car-rental search",
    description: "Search for car rentals with the QEEQ affiliate widget. Availability, costs, deposit terms and geographic coverage depend on the provider.",
    script: QEEQ_WIDGET_URL,
    website: approvedDiscoveryHref("https://www.qeeq.com/"),
  },
  localrent: {
    label: "Regional car search",
    title: "Localrent featured city search",
    description: "This Localrent affiliate widget includes a specific country and city preset (country=14, city=76611). It is not an all-countries inventory feed; change location inside the supplier widget if supported.",
    script: CAR_WIDGET_URL,
    website: approvedDiscoveryHref("https://localrent.com/"),
  },
} as const;

type Supplier = keyof typeof suppliers;
type Status = "loading" | "loaded" | "failed";

export default function TravelpayoutsCarWidget({initialSupplier="qeeq",dedicated=false}:{initialSupplier?:Supplier;dedicated?:boolean} = {}) {
  const [active, setActive] = useState<Supplier>(initialSupplier);
  const [status, setStatus] = useState<Status>("loading");
  const mountRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Travelpayouts injects content beside its script. Keep this script and
    // generated markup inside the car-rental module, never the global layout.
    mount.replaceChildren();
    const script = document.createElement("script");
    script.src = suppliers[active].script;
    script.async = true;
    script.charset = "utf-8";
    // Downloading a script is not proof that a booking surface appeared.
    let disposed = false;
    const hasBookingSurface = () => {
      const hasFrame = Array.from(mount.querySelectorAll("iframe")).some(frame => {
        const src = frame.getAttribute("src")?.trim();
        return Boolean(src && src !== "about:blank" && !frame.hidden &&
          frame.getAttribute("aria-hidden") !== "true");
      });
      const hasInlineForm = Boolean(mount.querySelector("form input:not([type=hidden]), form select")) &&
        Boolean(mount.querySelector("form button, form input[type=submit]"));
      return hasFrame || hasInlineForm;
    };
    const inspect = () => {
      if (!disposed && hasBookingSurface()) setStatus("loaded");
    };
    const observer = new MutationObserver(inspect);
    observer.observe(mount, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["src", "hidden", "aria-hidden"] });
    const timeout = window.setTimeout(() => {
      if (!disposed) setStatus(hasBookingSurface() ? "loaded" : "failed");
    }, 15000);
    script.onload = inspect;
    script.onerror = () => {
      if (!disposed && !hasBookingSurface()) setStatus("failed");
    };
    mount.appendChild(script);
    inspect();

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      observer.disconnect();
      script.onload = null;
      script.onerror = null;
      mount.replaceChildren();
    };
  }, [active, attempt]);

  function selectSupplier(next: Supplier) {
    if (next === active) return;
    setStatus("loading");
    setActive(next);
  }

  function retrySupplier() {
    setStatus("loading");
    setAttempt(value => value + 1);
  }

  return (
    <section id="car-rental-offers" aria-labelledby="car-widget-heading"
      className="scroll-mt-24 rounded-2xl max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 border border-[var(--border)] bg-[var(--card)] p-5 sm:p-7">
      <p className="hidden sm:block text-xs font-bold uppercase tracking-widest text-[var(--gold)]">GTH Mobility · Rental Search Options</p>
      <h2 id="car-widget-heading" className="mt-0 sm:mt-3 text-xl sm:text-2xl font-semibold">Find car rentals</h2>


      <div role="group" aria-label="Car rental suppliers" className="mt-5 flex flex-wrap gap-2">
        {(["qeeq", "localrent"] as const).map((key) => (
          <button key={key} type="button" aria-pressed={active === key} onClick={() => selectSupplier(key)}
            className={active === key
              ? "gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              : "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 text-sm font-semibold"}>
            <CarFront size={17} aria-hidden="true" />{suppliers[key].label}
          </button>
        ))}
      </div>

      <div className="mt-5 min-w-0 rounded-xl max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 border border-[var(--border)] bg-[var(--bg)] p-3 sm:p-5">
        <h3 className="font-semibold">{suppliers[active].title}</h3>

        {status === "loading" && <p role="status" className="mt-3 text-sm text-[var(--text-soft)]">Loading supplier tool…</p>}
        {status === "failed" && (
          <div className="mt-3 space-y-3">
            <p role="alert" className="text-sm leading-6 text-[var(--text-soft)]">
              The booking form could not display. Retry the connected search or switch to the other connected rental search.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={retrySupplier}
                className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold">
                Retry booking search
              </button>
              <button type="button" onClick={() => selectSupplier(active === "qeeq" ? "localrent" : "qeeq")}
                className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">
                Try another connected search
              </button>
            </div>
            <details className="text-xs leading-6 text-[var(--text-soft)]">
              <summary className="cursor-pointer">Independent website (untracked)</summary>
              <a href={suppliers[active].website} target="_blank" rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center gap-2 underline">
                Open independent provider website <ExternalLink size={15} aria-hidden="true" />
              </a>
              <p>This direct website link is not an affiliate-tracked handoff.</p>
            </details>
          </div>
        )}
        <div key={active + ":" + attempt} ref={mountRef} className={"mt-5 min-h-24 min-w-0 max-w-full max-md:mx-[calc(50%_-_50vw)] max-md:w-screen max-md:max-w-none max-md:overflow-visible max-md:[&>*]:max-w-full max-md:[&_iframe]:block max-md:[&_iframe]:w-full max-md:[&_iframe]:border-0 [&_iframe]:max-w-full "+(dedicated?"overflow-visible":"md:overflow-x-auto")}
          aria-label={suppliers[active].title} />
        <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">{suppliers[active].description}</p>
      </div>

      <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--text-soft)]">
        Choose a rental search. Only the selected provider widget loads,
        avoiding duplicate third-party tools. Bookings, vehicle availability, payment and support remain with the supplier.
      </p>

      <p className="mt-5 flex items-start gap-2 text-xs leading-6 text-[var(--text-soft)]">
        <ShieldCheck size={17} className="mt-1 shrink-0" aria-hidden="true" />
        <span data-nosnippet="">Partner widgets may earn GTH PRO an affiliate commission. Always verify the correct pickup city,
        vehicle class, mileage, card deposit, insurance, final taxes and cancellation conditions with the rental provider.</span>
      </p>
      <a href="/affiliate-disclosure" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--gold)] underline">
        <span data-nosnippet="">Our affiliate disclosure</span> <ExternalLink size={14} aria-hidden="true" />
      </a>
    </section>
  );
}
