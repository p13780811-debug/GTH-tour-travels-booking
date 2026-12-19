"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import {useHotelSearchParams,replaceHotelSearchCurrency} from "./useHotelSearchParams";
import { ExternalLink, Globe2, ShieldCheck } from "lucide-react";
import { HOTEL_BOOKING_ORIGIN, hotelBookingParams,
  hotelWhiteLabelUrl, parseHotelBookingSearch } from "@/lib/travel/hotel-whitelabel";
import {hotelCurrency} from "@/lib/travel/hotel-currency";
import NativeHotelSearch from "./NativeHotelSearch";
import WorldwideStayWidget from "./WorldwideStayWidget";
import {resolveHotelRoute} from "@/lib/travel/hotel-routing";
import {trackedHotelCityHref} from "@/lib/travel/klook-hotel-search";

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

export default function HotelBookingExperience({ searchPath = "/hotels", currency = "INR", directHandoff = false, compact = false, hostedSearchHref, children }: { searchPath?: "/hotels" | "/app/hotels";currency?:string;directHandoff?:boolean;compact?:boolean;hostedSearchHref?:string;children?:ReactNode }) {
  const embedResults = useSyncExternalStore(subscribeResultsViewport, resultsViewportSnapshot, serverResultsViewportSnapshot) && !directHandoff;
  const query = useHotelSearchParams();
  // The shared workspace owns the effective currency and query. Never let a
  // second route-context snapshot override the visible currency selector.
  const displayCurrency=hotelCurrency(currency);
  const stayQuery=query;
  // A text-only city cannot be converted to a supplier Place ID safely.
  // Carry the intent visibly, then require the official Nuitee destination picker.
  const countryHint = stayQuery.get("country") ?? undefined;
  const cityInput=(stayQuery.get("city")||stayQuery.get("destination")||"").replace(/-/g," ").trim().slice(0,80);
  const hotelInput=(stayQuery.get("name")||"").trim().slice(0,80);
  const cityHint=/^[\p{L}\p{M}\s.\x27-]{2,80}$/u.test(cityInput)?cityInput:"";
  const hotelHint=/^[\p{L}\p{M}\p{N}\s.\x27&-]{2,80}$/u.test(hotelInput)?hotelInput:"";
  const restored = parseHotelBookingSearch(new URLSearchParams(stayQuery.toString()));
  const restoredQuery = restored ? hotelBookingParams({...restored,currency:displayCurrency}).toString() : "";
  const bookingQuery=restoredQuery;
  const [showSearch, setShowSearch] = useState(!restoredQuery);
  // Public supplier URLs work independently of GTH redirect-route deployment/protection.
  // Saved booking URLs continue through the existing strict allowlist.
  const selectedStay = bookingQuery ? parseHotelBookingSearch(new URLSearchParams(bookingQuery)) : null;
  const handoff = selectedStay ? hotelWhiteLabelUrl(selectedStay) : "";
  // When a first-party card/master search explicitly supplied a city, use
  // the fixed-origin zero-API handoff instead of asking users to repeat it
  // in an SDK autocomplete. Other visits open the genuine supplier-hosted search.
  const cityParams = new URLSearchParams();
  const cityInputSafe = !["placeId","hotelId","occupancies"].some(key=>stayQuery.has(key)) &&
    ["city","destination","country","checkin","checkout","adults","rooms","currency"].every(key=>stayQuery.getAll(key).length<=1) &&
    ["checkin","checkout","adults","rooms"].every(key=>!stayQuery.has(key)||Boolean(stayQuery.get(key))&&stayQuery.get(key)!.length<=20);
  if (cityHint && !restored && cityInputSafe) {
    cityParams.set("city", cityHint);
    cityParams.set("currency", displayCurrency);
    if (countryHint !== undefined) cityParams.set("country", countryHint);
    for (const key of ["checkin", "checkout", "adults", "rooms"]) {
      const value = stayQuery.get(key);
      if (value && value.length <= 20 && stayQuery.getAll(key).length === 1) cityParams.set(key, value);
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
  const invalidStay = stayQuery.get("bookingError") === "invalid-stay" ||
    (["checkin","checkout","occupancies"].some(key=>stayQuery.has(key)) && !restored && !validCityStay);
  // Never throw an unknown city onto a generic supplier homepage without
  // preserving the selected city. Keep the original real supplier picker for it.
  const cityBookingHref = cityResolution?.status==="ready" ? "/api/hotels/booking?" + cityParams.toString() : "";
  const unmappedCityHref=cityResolution?.status==="unmapped"?cityResolution.url:"";
  const cityAlternativeHref=unmappedCityHref?trackedHotelCityHref(cityHint,countryHint):null;
  // The marketplace owns its embedded form; do not auto-navigate away from it.
  const hasCustomSearch=Boolean(children);
  useEffect(() => {
    if (cityBookingHref && !hasCustomSearch) window.location.replace(cityBookingHref);
  }, [cityBookingHref,hasCustomSearch]);
  useEffect(() => {
    setShowSearch(!restoredQuery);
  }, [restoredQuery]);
  const searchToggle = bookingQuery ? <button type="button" className="gth-btn gth-hotel-booking-action" aria-expanded={showSearch}
      aria-controls="hotel-live-search" onClick={() => setShowSearch(value => !value)}>
      {showSearch ? "Hide new search" : "Start a new hotel search"}
    </button> : null;

  return <section className="gth-hotel-booking" aria-labelledby="hotel-booking-heading">
    {compact ? <h1 id="hotel-booking-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">Find hotels</h1> : <div className="gth-hotel-booking-heading">
      <div><div className="hidden sm:block"><p className="gth-hotel-eyebrow"><Globe2 size={16} aria-hidden="true" /> GTH PRO worldwide hotel booking</p></div>
        <h2 id="hotel-booking-heading">Find your next stay</h2>
        {!children&&<p className="hidden sm:block">Search destinations worldwide. Explore supplier star ratings, photos, amenities and room options for your stay.</p>}
      </div>
    </div>}
    {cityBookingHref && !hasCustomSearch && <p role="status" className="gth-hotel-booking-note">Opening verified booking results or the supplier destination search for {cityHint}…</p>}
    {!children && unmappedCityHref && <div className="gth-hotel-booking-note">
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
    {!children && showSearch && searchToggle}
    {showSearch && hotelHint && <p role="status" className="gth-hotel-booking-note">
      <span className="min-w-0">Requested hotel: <strong>{hotelHint}</strong>. Select its actual matching record in worldwide search; GTH will not substitute a similarly named directory listing.</span>
    </p>}
    {!children && showSearch && !cityBookingHref && <div id="hotel-live-search" className="gth-hotel-search-panel">
      <WorldwideStayWidget key={displayCurrency} initialCurrency={displayCurrency} onCurrencyChange={replaceHotelSearchCurrency} fallbackKind="hosted" fallback={<NativeHotelSearch key={displayCurrency} currency={displayCurrency} href={unmappedCityHref||hostedSearchHref}/>}/>
    </div>}
    {invalidStay && <p role="alert" className="gth-hotel-booking-note">This saved booking link has incomplete or expired stay details. Please choose your destination, dates and guests again.</p>}
    {!children && !handoff && (!showSearch||Boolean(cityBookingHref)) && <a className="gth-btn gth-hotel-booking-action mt-3" href={handoff || `${HOTEL_BOOKING_ORIGIN}/?language=en&currency=${displayCurrency}`}
      target="_blank" rel="noopener noreferrer">Open secure booking site <ExternalLink size={16} aria-hidden="true" /></a>}

    {children}
    {!compact && !children && <aside className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm text-[var(--text-soft)]" aria-label="Explore hotels without dates">
      <p>Still choosing where to stay? Browse the GTH PRO hotel directory without dates. Directory listings are for discovery, not proof of live rooms or prices. Exact booking links appear only for independently reviewed hotel matches.</p>
      <a href={`${searchPath}?view=directory`} className="gth-btn mt-3 inline-flex min-h-11 items-center gap-2 font-semibold">
        Browse hotels without dates <ExternalLink size={16} aria-hidden="true" />
      </a>
    </aside>}

    <div className="gth-hotel-booking-results">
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
    {!children && !showSearch && searchToggle}
    <p className="gth-hotel-booking-note"><ShieldCheck size={16} aria-hidden="true" />
      {compact ? "Review the full price and cancellation terms before paying." : "Hotel content and rates are supplied by our booking provider. Review taxes, room inclusions and cancellation terms before paying."}
    </p>
  </section>;
}
