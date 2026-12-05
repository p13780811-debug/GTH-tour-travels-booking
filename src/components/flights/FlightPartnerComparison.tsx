import Link from "next/link";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
import {localMarketplacePlaces} from "@/lib/travel/marketplace-places";
import {comparisonCurrencies,comparisonPath,flightComparisonLinks,readFlightComparison,type ComparisonSurface} from "@/lib/flights/partner-comparison";

const input = "mt-1 block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
const card = "min-w-0 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4";
const action = "gth-btn inline-flex min-h-11 items-center rounded-xl px-3";
const partnerRel = "noopener noreferrer sponsored";
const airport = (code: string) => code ? localMarketplacePlaces(code,true).find(place=>place.code===code) ?? {code,name:"Airport",countryCode:""} : undefined;

export default function FlightPartnerComparison({query,surface}:{query:Parameters<typeof readFlightComparison>[0];surface:ComparisonSurface}) {
  const {context,submitted,valid,today,latest} = readFlightComparison(query);
  const links = valid ? flightComparisonLinks(context,surface) : null;
  return <section id="flight-comparison" aria-labelledby="flight-comparison-title" className="gth-glass my-6 scroll-mt-24 rounded-2xl border border-[var(--border)] p-4 sm:p-6">
    <h2 id="flight-comparison-title" className="text-xl font-bold">Compare flight booking options</h2>
    <p className="mt-2 text-sm text-[var(--text-soft)]">Enter your itinerary once and open matching booking searches. Final price, availability and terms are confirmed on the booking site.</p>
    <details open={submitted} className="mt-3">
      <summary className="cursor-pointer rounded-lg py-3 font-semibold">{submitted ? "Edit comparison itinerary" : "Compare booking searches"}</summary>
      <form method="GET" action={comparisonPath(surface)+"#flight-comparison"} className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="compare" value="1"/>
        <MarketplacePlaceField name="origin" label="Comparison departure airport" airport field={input} initialPlace={airport(context.origin)}/>
        <MarketplacePlaceField name="destination" label="Comparison arrival airport" airport field={input} initialPlace={airport(context.destination)}/>
        <label className="text-xs font-semibold">Departure date<input type="date" name="departDate" min={today} max={latest} required defaultValue={context.departDate} className={input}/></label>
        <label className="text-xs font-semibold">Return date (optional)<input type="date" name="returnDate" min={today} max={latest} defaultValue={context.returnDate} className={input}/></label>
        <label className="text-xs font-semibold">Travelers<select name="people" defaultValue={context.people} className={input}>{Array.from({length:8},(_,i)=>i+1).map(n=><option value={n} key={n}>{n}</option>)}</select></label>
        <label className="text-xs font-semibold">Preferred currency<select name="currency" defaultValue={context.currency} className={input}><option value="">Provider default</option>{comparisonCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
        <button className="gth-btn-gold min-h-12 rounded-xl px-4 font-semibold" type="submit">Show booking searches</button>
      </form>
    </details>
    {submitted && !valid && <p role="alert" className="mt-3 text-sm">Choose two different airports, a valid upcoming departure date, and a later return date if needed.</p>}
    <div className="mt-4">
      {links && <p className="mb-3 break-words text-sm font-semibold">Itinerary: {context.origin} to {context.destination} · {context.departDate}{context.returnDate ? " to "+context.returnDate : " · One way"} · {context.people} traveler{context.people==="1"?"":"s"}{context.currency ? " · "+context.currency+" preferred" : ""}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <article className={card}><h3 className="font-semibold">Global flight search</h3>
          <p className="my-2 text-sm">{links ? "Route, dates and traveler count are passed through the existing flight search where supported. Confirm currency on the partner." : "Enter an itinerary to check prices."}</p>
          {links && <a className={action} href={links.aviasales} target="_blank" rel={partnerRel} aria-label="Open global flight search on Aviasales, in a new tab">Open global flight search</a>}
        </article>
        <article className={card}><h3 className="font-semibold">Regional flight search</h3>
          <p className="my-2 text-sm">{links?.twelveGo ? "Check the selected airport, dates and traveler count on 12Go. Return date and currency are not passed automatically." : links ? "No verified regional flight link for this airport pair. Use the global flight search above." : "Availability of an exact partner link depends on the airport pair."}</p>
          {links?.twelveGo && <a className={action} href={links.twelveGo} target="_blank" rel={partnerRel} aria-label="Open regional flight search on 12Go, in a new tab">Open regional flight search</a>}
          <p className="mt-2 text-xs text-[var(--text-soft)]">Powered by 12Go.</p>
        </article>
      </div>
      {links && <Link href={links.otherSurface} className="mt-3 inline-flex min-h-11 items-center text-sm underline">{surface === "app" ? "Open this comparison on the website" : "Open this comparison in GTH PRO App"}</Link>}
      <p className="mt-3 text-xs text-[var(--text-soft)]">GTH PRO does not quote live fares on this page. GTH may receive commission on eligible partner bookings.</p>
    </div>
  </section>;
}
