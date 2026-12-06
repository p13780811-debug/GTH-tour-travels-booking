import FlightSupplierTabs from "./FlightSupplierTabs";
import {tripFlightSearchHref} from "@/lib/travel/trip-direct-affiliate";
import MarketplacePlaceField from "@/components/mobile/MarketplacePlaceField";
import {localMarketplacePlaces} from "@/lib/travel/marketplace-places";
import {comparisonCurrencies,comparisonPath,flightComparisonLinks,readFlightComparison,type ComparisonSurface} from "@/lib/flights/partner-comparison";

const input = "mt-1 block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
const airport = (code: string) => code ? localMarketplacePlaces(code,true).find(place=>place.code===code) ?? {code,name:"Airport",countryCode:""} : undefined;

export default function FlightPartnerComparison({query,surface}:{query:Parameters<typeof readFlightComparison>[0];surface:ComparisonSurface}) {
  const {context,submitted,valid,today,latest} = readFlightComparison(query);
  const links = submitted && valid ? {
    ...flightComparisonLinks(context,surface),
    tripCom:context.returnDate?null:tripFlightSearchHref(context.origin,context.destination,context.departDate,context.people),
  } : null;
  return <section id="flight-comparison" aria-labelledby="flight-comparison-title" className="gth-glass my-6 scroll-mt-24 rounded-2xl border border-[var(--border)] p-4 sm:p-6">
    <h2 id="flight-comparison-title" className="text-xl font-bold">Compare flight booking options</h2>
    <p className="mt-2 text-sm text-[var(--text-soft)]">Enter your itinerary once and open matching booking searches. Final price, availability and terms are confirmed on the booking site.</p>
    <FlightSupplierTabs key={JSON.stringify(context)} context={context} links={links} surface={surface}>
      <form method="GET" action={comparisonPath(surface)+"#flight-comparison"} className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input type="hidden" name="compare" value="1"/>
        <MarketplacePlaceField name="origin" label="Comparison departure airport" airport field={input} initialPlace={airport(context.origin)}/>
        <MarketplacePlaceField name="destination" label="Comparison arrival airport" airport field={input} initialPlace={airport(context.destination)}/>
        <label className="text-xs font-semibold">Departure date<input type="date" name="departDate" min={today} max={latest} required defaultValue={context.departDate} className={input}/></label>
        <label className="text-xs font-semibold">Return date (optional)<input type="date" name="returnDate" min={today} max={latest} defaultValue={context.returnDate} className={input}/></label>
        <label className="text-xs font-semibold">Travelers<select name="people" defaultValue={context.people} className={input}>{Array.from({length:8},(_,i)=>i+1).map(n=><option value={n} key={n}>{n}</option>)}</select></label>
        <label className="text-xs font-semibold">Preferred currency<select name="currency" defaultValue={context.currency} className={input}><option value="">Provider default</option>{comparisonCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
        <button className="gth-btn-gold min-h-12 rounded-xl px-4 font-semibold" type="submit">Compare flights</button>
      </form>
    </FlightSupplierTabs>
    {submitted && !valid && <p role="alert" className="mt-3 text-sm">Choose two different airports, a valid upcoming departure date, and a later return date if needed.</p>}
    <p className="mt-3 text-xs text-[var(--text-soft)]">GTH PRO does not quote live fares on this page. GTH may receive commission on eligible partner bookings.</p>
  </section>;
}
