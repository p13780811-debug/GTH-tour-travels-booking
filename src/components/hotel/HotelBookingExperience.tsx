"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Globe2, RotateCcw, ShieldCheck } from "lucide-react";
import { HOTEL_BOOKING_ORIGIN, HOTEL_WIDGET_SCRIPT, hotelBookingParams,
  hotelWidgetSearchParams, hotelWhiteLabelUrl, parseHotelBookingSearch } from "@/lib/travel/hotel-whitelabel";
import {hotelCurrency} from "@/lib/travel/hotel-currency";
import NativeHotelSearch from "./NativeHotelSearch";
import {resolveHotelRoute} from "@/lib/travel/hotel-routing";
import {trackedHotelCityHref} from "@/lib/travel/klook-hotel-search";

type SearchSDK = {
  init: (options: { domain: string; deepLinkParams: string }) => void;
  SearchBar: { create: (options: {
    selector: string; primaryColor: string;
    labelsOverride: { searchAction: string; placePlaceholderText: string };
    onSearchClick: (value: unknown) => void;
  }) => Promise<void> };
};
type WidgetWindow = Window & { LiteAPI?: SearchSDK };
// Vendor styles/listeners are confined to a disposable document, not the GTH shell.
const searchDocument = '<!doctype html><html lang="en" class="gth-hotel-widget-root"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Search worldwide hotels</title></head><body class="gth-hotel-search-widget"><main id="gth-hotel-search"></main></body></html>';

// A hosted cross-origin booking page cannot inherit our responsive card styles.
// Keep it embedded only when the viewport has room for the supplier layout.
const embeddedResultsMedia = "(min-width: 1024px)";
function subscribeResultsViewport(onChange: () => void) {
  const media = window.matchMedia(embeddedResultsMedia);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function resultsViewportSnapshot() { return window.matchMedia(embeddedResultsMedia).matches; }
function serverResultsViewportSnapshot() { return false; }

export default function HotelBookingExperience({ searchPath = "/hotels", currency = "INR", directHandoff = false, compact = false, nativeSearch = false }: { searchPath?: "/hotels" | "/app/hotels";currency?:string;directHandoff?:boolean;compact?:boolean;nativeSearch?:boolean }) {
  const displayCurrency=hotelCurrency(currency);
  const router = useRouter();
  const embedResults = useSyncExternalStore(subscribeResultsViewport, resultsViewportSnapshot, serverResultsViewportSnapshot) && !directHandoff;
  const query = useSearchParams();
  // A text-only city cannot be converted to a supplier Place ID safely.
  // Carry the intent visibly, then require the official Nuitee destination picker.
  const countryHint = query.get("country") ?? undefined;
  const cityInput=(query.get("city")||query.get("destination")||"").replace(/-/g," ").trim().slice(0,80);
  const hotelInput=(query.get("name")||"").trim().slice(0,80);
  const cityHint=/^[\p{L}\p{M}\s.\x27-]{2,80}$/u.test(cityInput)?cityInput:"";
  const hotelHint=/^[\p{L}\p{M}\p{N}\s.\x27&-]{2,80}$/u.test(hotelInput)?hotelInput:"";
  const restored = parseHotelBookingSearch(new URLSearchParams(query.toString()));
  const restoredQuery = restored ? hotelBookingParams(restored).toString() : "";
  const [bookingQuery, setBookingQuery] = useState(restoredQuery);
  const [showSearch, setShowSearch] = useState(!restoredQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const searchFrame = useRef<HTMLIFrameElement>(null);
  const dispose = useRef<(() => void) | null>(null);
  const initializedDocument = useRef<Document | null>(null);
  const resultSection = useRef<HTMLDivElement>(null);
  const scrollToResults = useRef(false);
  // Public supplier URLs work independently of GTH redirect-route deployment/protection.
  // The same strict allowlist validates both SDK callbacks and restored query strings.
  const selectedStay = bookingQuery ? parseHotelBookingSearch(new URLSearchParams(bookingQuery)) : null;
  const handoff = selectedStay ? hotelWhiteLabelUrl(selectedStay) : "";
  // When a first-party card/master search explicitly supplied a city, use
  // the fixed-origin zero-API handoff instead of asking users to repeat it
  // in an SDK autocomplete. Other visits still use the genuine supplier SDK.
  const cityParams = new URLSearchParams();
  const cityInputSafe = !["placeId","hotelId","occupancies"].some(key=>query.has(key)) &&
    ["city","destination","country","checkin","checkout","adults","rooms","currency"].every(key=>query.getAll(key).length<=1) &&
    ["checkin","checkout","adults","rooms"].every(key=>!query.has(key)||Boolean(query.get(key))&&query.get(key)!.length<=20);
  if (cityHint && !restored && cityInputSafe) {
    cityParams.set("city", cityHint);
    cityParams.set("currency", displayCurrency);
    if (countryHint !== undefined) cityParams.set("country", countryHint);
    for (const key of ["checkin", "checkout", "adults", "rooms"]) {
      const value = query.get(key);
      if (value && value.length <= 20 && query.getAll(key).length === 1) cityParams.set(key, value);
    }
  }
  const cityResolution = cityParams.has("city") ? resolveHotelRoute({
    destination:cityHint,currency:displayCurrency,countryCode:countryHint,
    checkIn:cityParams.get("checkin")??undefined,
    checkOut:cityParams.get("checkout")??undefined,
    adults:cityParams.get("adults")??undefined,
    rooms:cityParams.get("rooms")??undefined,
  }) : null;
  // A valid city-and-date handoff is not a malformed saved Place ID search.
  const validCityStay = cityInputSafe && cityResolution !== null && cityResolution.status !== "invalid";
  const invalidStay = query.get("bookingError") === "invalid-stay" ||
    (["checkin","checkout","occupancies"].some(key=>query.has(key)) && !restored && !validCityStay);
  // Never throw an unknown city onto a generic supplier homepage without
  // preserving the selected city. Keep the original real supplier picker for it.
  const cityBookingHref = cityResolution?.status==="ready" ? "/api/hotels/booking?" + cityParams.toString() : "";
  const unmappedCityHref=cityResolution?.status==="unmapped"?cityResolution.url:"";
  const cityAlternativeHref=unmappedCityHref?trackedHotelCityHref(cityHint,countryHint):null;
  useEffect(() => {
    if (cityBookingHref) window.location.replace(cityBookingHref);
  }, [cityBookingHref]);
  useEffect(() => {
    setBookingQuery(restoredQuery);
    if (restoredQuery) setShowSearch(false);
  }, [restoredQuery]);
  useEffect(() => () => { dispose.current?.(); }, []);
  useEffect(() => {
    if (!bookingQuery || showSearch || !scrollToResults.current) return;
    scrollToResults.current = false;
    resultSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [bookingQuery, showSearch]);

  const search = useCallback((payload: unknown) => {
    const params = hotelWidgetSearchParams(payload, displayCurrency);
    if (!params) {
      setError("Please select a destination, valid stay dates and guest ages, then search again.");
      return;
    }
    const stay = parseHotelBookingSearch(params);
    if (!stay) return;
    if (directHandoff || !window.matchMedia(embeddedResultsMedia).matches) {
      // Same-tab navigation gives the supplier the actual phone viewport and
      // leaves Back pointing to the search, rather than a redirect loop.
      window.location.assign(hotelWhiteLabelUrl(stay));
      return;
    }
    const value = params.toString();
    dispose.current?.();
    scrollToResults.current = true;
    setError(""); setBookingQuery(value); setShowSearch(false);
    router.replace(`${searchPath}?view=booking&${value}`, { scroll: false });
  }, [router, searchPath, displayCurrency, directHandoff]);

  const loadSearch = useCallback(async () => {
    const frame = searchFrame.current, doc = frame?.contentDocument;
    const win = frame?.contentWindow as WidgetWindow | null;
    if (!frame || !doc || !win || initializedDocument.current === doc) return;
    dispose.current?.();
    initializedDocument.current = doc;
    let active = true;
    let layoutObserver: MutationObserver | undefined;
    let themeObserver: MutationObserver | undefined;
    let resizeObserver: ResizeObserver | undefined;
    const deadline = window.setTimeout(() => {
      if (active) { setLoading(false); setError("Hotel search is taking longer than expected. Retry or open our secure booking site below."); }
    }, 20000);
    let revealedPopup: HTMLElement | null = null;
    let revealedBottom = 0;
    const resize = () => {
      // Dynamic content height is layout state. Visual styles stay in globals.css.
      if (!active) return;
      let bottom = doc.body.scrollHeight;
      let visiblePopup: HTMLElement | null = null;
      for (const popup of doc.querySelectorAll<HTMLElement>(".simple-typeahead-list")) {
        if (!popup.getClientRects().length || win.getComputedStyle(popup).visibility === "hidden") continue;
        bottom = Math.max(bottom, popup.getBoundingClientRect().bottom + win.scrollY);
        visiblePopup = popup;
      }
      const height = String(Math.min(1200, Math.max(110, Math.ceil(bottom) + 24)));
      if (frame.height !== height) frame.height = height;
      // A fixed dropdown can fit its iframe yet still be below the outer viewport.
      // Reveal only a newly opened/growing popup while the visitor is interacting.
      // Never steal scroll on unrelated mutations or after the visitor scrolls.
      if (!visiblePopup) { revealedPopup = null; revealedBottom = 0; return; }
      const bounds = visiblePopup.getBoundingClientRect();
      const changed = revealedPopup !== visiblePopup || bounds.bottom > revealedBottom + 1;
      revealedPopup = visiblePopup;
      revealedBottom = bounds.bottom;
      if (changed && (doc.activeElement === doc.querySelector(".search-input") || visiblePopup.contains(doc.activeElement))) {
        const frameBounds = frame.getBoundingClientRect();
        if (frameBounds.top + bounds.bottom > window.innerHeight - 24 || frameBounds.top + bounds.top < 24) {
          frame.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        }
      }
    };
    dispose.current = () => {
      active = false; window.clearTimeout(deadline);
      layoutObserver?.disconnect(); themeObserver?.disconnect(); resizeObserver?.disconnect();
      win.removeEventListener("resize", resize);
    };
    setLoading(true); setError("");
    const syncTheme = () => {
      doc.documentElement.className = `${document.documentElement.className} gth-hotel-widget-root`;
    };
    syncTheme();
    themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    try {
      await new Promise<void>((resolve, reject) => {
        const script = doc.createElement("script");
        script.src = HOTEL_WIDGET_SCRIPT;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Hotel search unavailable"));
        doc.head.appendChild(script);
      });
      if (!active) return;
      if (!win.LiteAPI) throw new Error("Hotel search unavailable");
      const color = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim();
      win.LiteAPI.init({ domain: new URL(HOTEL_BOOKING_ORIGIN).hostname, deepLinkParams: `language=en&currency=${displayCurrency}` });
      await win.LiteAPI.SearchBar.create({
        selector: "#gth-hotel-search", primaryColor: color,
        labelsOverride: { searchAction: "Find rooms", placePlaceholderText: "City, airport or landmark worldwide" },
        onSearchClick: value => { if (active) search(value); },
      });
      if (!active) return;
      // The supplier may inject its light-theme CSS while creating SearchBar.
      // Apply the existing GTH global stylesheet LAST inside this isolated frame;
      // do not add a second theme or alter the booking/provider callbacks.
      for (const sheet of document.querySelectorAll('link[rel="stylesheet"], style')) {
        doc.head.appendChild(sheet.cloneNode(true));
      }
      const enhanced = new WeakSet<HTMLElement>();
      const enhanceSearchControls = () => {
        const destination = doc.querySelector<HTMLInputElement>(".search-input");
        destination?.setAttribute("aria-label", "Worldwide hotel destination");
        const controls: [string, string][] = [
          [".desktop-dates .date-description", "Choose check-in and checkout dates"],
          [".mobile-checkin .date-description", "Choose check-in date"],
          [".mobile-checkout .date-description", "Choose checkout date"],
          [".field.last > span", "Choose guests and rooms; guest counts apply per room"],
        ];
        for (const [selector, label] of controls) {
          const control = doc.querySelector<HTMLElement>(selector);
          if (!control) continue;
          control.setAttribute("role", "button"); control.tabIndex = 0;
          control.setAttribute("aria-label", label);
          if (!enhanced.has(control)) control.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); control.click(); }
          });
          enhanced.add(control);
        }
      };
      enhanceSearchControls();
      const labelGuestControls = () => {
        for (const row of doc.querySelectorAll(".guest-control")) {
          const label = row.querySelector("label")?.textContent?.trim();
          if (!label) continue;
          const buttons = row.querySelectorAll("button");
          buttons[0]?.setAttribute("aria-label", `Decrease ${label.toLowerCase()}`);
          buttons[1]?.setAttribute("aria-label", `Increase ${label.toLowerCase()}`);
          row.querySelector("input")?.setAttribute("aria-label", label);
        }
      };
      layoutObserver = new MutationObserver(() => { enhanceSearchControls(); labelGuestControls(); resize(); });
      layoutObserver.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(doc.body);
      win.addEventListener("resize", resize);
      resize(); window.clearTimeout(deadline); setLoading(false);
    } catch {
      if (active) {
        window.clearTimeout(deadline); setLoading(false);
        setError("Hotel search could not load. Retry or use our secure booking site below.");
      }
    }
  }, [search, displayCurrency]);

  // A streamed srcDoc can finish loading before React hydrates on a direct
  // visit. Bootstrap the already-ready document as well as listening to load.
  // The document guard makes those two paths share one SDK initialization.
  useEffect(() => {
    if (!nativeSearch && showSearch && searchFrame.current?.contentDocument?.readyState === "complete") void loadSearch();
  }, [loadSearch, showSearch, attempt, nativeSearch]);

  const searchToggle = bookingQuery ? <button type="button" className="gth-btn gth-hotel-booking-action" aria-expanded={showSearch}
      aria-controls="hotel-live-search" onClick={() => setShowSearch(value => !value)}>
      {showSearch ? "Hide new search" : "Start a new hotel search"}
    </button> : null;

  return <section className="gth-hotel-booking" aria-labelledby="hotel-booking-heading">
    {compact ? <h1 id="hotel-booking-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">Find hotels</h1> : <div className="gth-hotel-booking-heading">
      <div><div className="hidden sm:block"><p className="gth-hotel-eyebrow"><Globe2 size={16} aria-hidden="true" /> GTH PRO worldwide hotel booking</p></div>
        <h2 id="hotel-booking-heading">Find your next stay</h2>
        <p className="hidden sm:block">Search destinations worldwide. Explore supplier star ratings, photos, amenities and room options for your stay.</p>
      </div>
    </div>}
    {cityBookingHref && <p role="status" className="gth-hotel-booking-note">Opening verified booking results or the supplier destination search for {cityHint}…</p>}
    {unmappedCityHref && <div className="gth-hotel-booking-note">
      <div className="min-w-0 w-full space-y-3 text-sm leading-6">
        <p>Find stays in <strong>{cityHint}</strong>. Choose the destination in the genuine worldwide hotel search below; no unsupported city ID will be guessed.</p>
        <div className="flex flex-wrap gap-2">
          {cityAlternativeHref && <a href={cityAlternativeHref} rel="sponsored noopener noreferrer"
            className="gth-btn-gold inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm">
            Explore {cityHint} hotels on the alternative booking network <ExternalLink size={15} aria-hidden="true"/>
          </a>}
          <a href={unmappedCityHref} target="_blank" rel="noopener noreferrer"
            className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm">
            Open worldwide hotel search <ExternalLink size={15} aria-hidden="true"/>
          </a>
        </div>
        <p className="text-xs text-[var(--text-soft)]">Confirm dates, guests, exact hotel and room availability with the booking network.</p>
      </div>
    </div>}
    {showSearch && searchToggle}
    {showSearch && hotelHint && <p role="status" className="gth-hotel-booking-note">
      <span className="min-w-0">Requested hotel: <strong>{hotelHint}</strong>. Select its actual matching record in worldwide search; GTH will not substitute a similarly named directory listing.</span>
    </p>}
    {showSearch && !cityBookingHref && <div id="hotel-live-search" className="gth-hotel-search-panel">
      {nativeSearch ? <NativeHotelSearch key={displayCurrency} currency={displayCurrency}/> : <>
      {loading && <p role="status">Loading worldwide hotel search…</p>}
      <iframe key={attempt} ref={searchFrame} srcDoc={searchDocument} onLoad={() => void loadSearch()}
        title="Worldwide hotel destination, dates and guests" className="gth-hotel-search-frame" height="110"
        aria-describedby="hotel-room-occupancy-help" sandbox="allow-scripts allow-same-origin" />
      </>}
      <p id="hotel-room-occupancy-help">Guests and child ages apply to each room. For rooms with different guests, use the secure booking site.</p>
    </div>}
    {invalidStay && <p role="alert" className="gth-hotel-booking-note">This saved booking link has incomplete or expired stay details. Please choose your destination, dates and guests again.</p>}
    {error && <div role="alert" className="gth-hotel-booking-error"><p>{error}</p>
      <button type="button" className="gth-btn gth-hotel-booking-action" onClick={() => {
        dispose.current?.(); setLoading(true); setError(""); setShowSearch(true); setAttempt(value => value + 1);
      }}><RotateCcw size={16} aria-hidden="true" /> Retry hotel search</button>
    </div>}
    {!handoff && <a className="gth-btn gth-hotel-booking-action mt-3" href={handoff || `${HOTEL_BOOKING_ORIGIN}/?language=en&currency=${displayCurrency}`}
      target="_blank" rel="noopener noreferrer">Open secure booking site <ExternalLink size={16} aria-hidden="true" /></a>}

    {!compact && <aside className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm text-[var(--text-soft)]" aria-label="Explore hotels without dates">
      <p>Still choosing where to stay? Browse the GTH PRO hotel directory without dates. Directory listings are for discovery, not proof of live rooms or prices. Exact booking links appear only for independently reviewed hotel matches.</p>
      <a href={`${searchPath}?view=directory`} className="gth-btn mt-3 inline-flex min-h-11 items-center gap-2 font-semibold">
        Browse hotels without dates <ExternalLink size={16} aria-hidden="true" />
      </a>
    </aside>}

    <div ref={resultSection} className="gth-hotel-booking-results">
      {handoff && <>
        <div className="gth-hotel-booking-heading"><div><h3>{embedResults ? "Your stay, rooms and booking options" : "Your hotel results"}</h3>
          <p>{embedResults ? "Explore hotel details below. Use the secure booking site for a full-window experience and payment." : "View hotels, total prices and room options on our secure booking site."}</p></div>
          <a className="gth-btn-gold gth-hotel-booking-action" href={handoff} target={embedResults ? "_blank" : undefined} rel="noopener noreferrer">
            Continue on secure booking site <ExternalLink size={16} aria-hidden="true" /></a>
        </div>
        {embedResults && <iframe key={handoff} src={handoff} title="GTH PRO hotel availability, amenities and room booking"
          className="gth-hotel-results-frame" height="1000" referrerPolicy="no-referrer" />}
        {embedResults && <p className="gth-hotel-booking-note">If results are blocked by your browser, use “Continue on secure booking site”. This link keeps the dates and guests from your GTH search.</p>}
      </>}
    </div>
    {!showSearch && searchToggle}
    <p className="gth-hotel-booking-note"><ShieldCheck size={16} aria-hidden="true" />
      {compact ? "Review the full price and cancellation terms before paying." : "Hotel content and rates are supplied by our booking provider. Review taxes, room inclusions and cancellation terms before paying."}
    </p>
  </section>;
}
