import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {getRailPass,railPassHandoffHref} from "@/lib/travel/transport-console-data";
import {Plane,TrainFront,BusFront,Ship,CarFront,Route,Ticket,MapPin,Hotel,Compass,ArrowRight} from "lucide-react";
import {TransportJourneyFields,FlagshipTransportConsole,TravelpayoutsCarWidget,TransferProviderWidgets,KiwiFlightResults,TransportMarketplaceLanding,ConnectedGroundWorkspace} from "@/components/travel/TransportClientSurfaces";
import JourneyGallery from "@/components/travel/JourneyGallery";
import MediaCredits from "@/components/media/MediaCredits";
import {approvedTransportPhotos} from "@/lib/media/mediaRegistry";
import AirportJourneyServices from "@/components/travel/AirportJourneyServices";
import FlightPartnerComparison from "@/components/flights/FlightPartnerComparison";
import {resolveWorldwideAirport} from "@/lib/flights/worldwide-airports.server";
import {readTransportMarketplace,transportMarketplaceHref,type MarketplaceMode} from "@/lib/travel/transport-marketplace-context";

export const metadata:Metadata={
  alternates:{canonical:"/transport"},
  title:"Worldwide Transport Marketplace | GTH PRO",
  description: "Plan your journey with worldwide flights, trains, buses, ferries, airport transfers, car rentals, cruises and rail passes in one travel marketplace.", openGraph: { title: "Worldwide Transport Marketplace | GTH PRO", description: "Plan your journey with worldwide flights, trains, buses, ferries, airport transfers, car rentals, cruises and rail passes in one travel marketplace." },
};
const categories=[
  {mode:"flight",label:"Flights",Icon:Plane},
  {mode:"train",label:"Trains",Icon:TrainFront},
  {mode:"bus",label:"Buses",Icon:BusFront},
  {mode:"ferry",label:"Ferries",Icon:Ship},
  {mode:"transfer",label:"Airport transfers",Icon:Route},
  {mode:"cars",label:"Car rentals",Icon:CarFront},
  {mode:"cruise",label:"Cruises",Icon:Ship},
  {mode:"pass",label:"Rail passes",Icon:Ticket},
] as const;
const action="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold";
type Params=Record<string,string|string[]|undefined>;

export default async function TransportPage({searchParams}:{searchParams:Promise<Params>}){
  const raw=await searchParams;
  const {mode,journey,today,latest,error}=readTransportMarketplace(raw);
  const dedicated=raw.view==="booking";
  const selectedPass=dedicated&&mode==="pass"?getRailPass(raw.pass):undefined;
  if(dedicated&&mode==="pass"&&raw.pass!==undefined&&!selectedPass)notFound();
  const initialCar=raw.supplier==="localrent"?"localrent":"qeeq";
  const initialTransfer=raw.supplier==="airport"?"airport":raw.supplier==="compact"?"compact":raw.supplier==="additional"?"additional":"options";
  const active:MarketplaceMode=mode==="kiwi"?"flight":mode;
  const origin=/^[A-Z]{3}$/.test(journey.from)?await resolveWorldwideAirport(journey.from).catch(()=>null):null;
  const destination=/^[A-Z]{3}$/.test(journey.to)?await resolveWorldwideAirport(journey.to).catch(()=>null):null;
  const place=destination?.city||journey.to.replace(/,\s*[A-Z]{2}$/,"").trim();
  const country=destination?.countryCode||/,\s*([A-Z]{2})$/.exec(journey.to)?.[1]||"";
  const hotelParams=new URLSearchParams({travelMode:"hotels"});
  // Carry only a city identity, never infer a hotel stay or local arrival time.
  if(place&&/^[\p{L}\p{M} .'-]{2,80}$/u.test(place)){hotelParams.set("tripCity",place);if(country)hotelParams.set("tripCountry",country);}
  if(journey.currency)hotelParams.set("tripCurrency",journey.currency);
  const toursParams=new URLSearchParams();
  if(place)toursParams.set("city",place);if(country)toursParams.set("country",country);
  const flightQuery={origin:origin?.code,destination:destination?.code,departDate:journey.date,returnDate:journey.returnDate,people:journey.people,currency:journey.currency};
  if(!dedicated)return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]" data-gth-transport-marketplace="true"><TransportMarketplaceLanding initialJourney={journey} initialMode={mode} today={today} latest={latest}/><div className="mx-auto max-w-7xl px-4 pb-6"><MediaCredits selections={approvedTransportPhotos.filter(credit=>!["property","tender"].includes(credit.category)).map(credit=>({url:"/images/transport/"+credit.file,identity:credit.sha256,kind:"licensed-editorial" as const,alt:credit.subject,credit}))}/></div><PartnerSpotlight placement="transport"/></main>;
  return <main className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text)]" data-gth-transport-marketplace="true">
    <div data-transport-booking={dedicated?"true":undefined} className="mx-auto w-full max-w-7xl min-w-0 space-y-4 px-4 pb-24 pt-4 sm:px-6 sm:pt-7">
      <nav aria-label="Travel navigation" className="flex flex-wrap items-center gap-2 text-sm"><Link href="/travel" className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]">Travel</Link><Link href="/transport" className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 font-semibold text-[var(--text)]">Transport marketplace</Link><Link href="/travel/airports" className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]">Airport explorer</Link><Link href="/mobility" className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-[var(--text)]">Local mobility</Link></nav>
      {dedicated?<header className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><Link href={selectedPass?"/transport?mode=pass&view=marketplace":transportMarketplaceHref(mode,journey).replace("#transport-workspace","&view=marketplace")} className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-4 text-sm">Back to transport marketplace</Link><h1 className="mt-2 text-2xl font-bold">{selectedPass?selectedPass.name:(categories.find(category=>category.mode===active)?.label??"Transport")+" search"}</h1><p className="mt-1 text-sm text-[var(--text-soft)]">{selectedPass?"Review your selected rail pass and confirm eligibility, dates and availability with the booking provider.":"Search live schedules and routes worldwide."}</p></header>:<header className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">GTH PRO · Unified travel marketplace</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Every journey. One workspace.</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-soft)]">Find transport by air, land and sea. Switch services without losing your saved travel plan, then confirm real availability with the booking provider.</p>
        <nav aria-label="Choose transport service" className="mt-5 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map(({mode:category,label,Icon})=><a key={category} href={transportMarketplaceHref(category,journey)} aria-current={active===category?"page":undefined} className={(active===category?"gth-btn-gold":"border border-[var(--border)] bg-[var(--card)] text-[var(--text)]")+" flex min-h-16 min-w-0 flex-col items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-xs font-semibold"}><Icon size={22} aria-hidden="true"/>{label}</a>)}
        </nav>
      </header>}
      {!selectedPass&&(journey.from||journey.to||journey.date)&&<section aria-label="Saved journey" className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-sm">
        <MapPin size={18} aria-hidden="true" className="shrink-0 text-[var(--gold)]"/><span className="min-w-0 break-words font-semibold">{journey.from||"Choose origin"} → {journey.to||"Choose destination"}</span><span className="text-[var(--text-soft)]">{[journey.date,journey.returnDate,journey.people+" travellers",journey.currency].filter(Boolean).join(" · ")}</span><a href={"/transport?mode="+mode+"#transport-workspace"} className="ml-auto underline">Clear plan</a>
      </section>}
      {!dedicated&&mode!=="train"&&mode!=="bus"&&mode!=="ferry"&&mode!=="cars"&&mode!=="transfer"&&<TransportJourneyFields key={JSON.stringify(journey)+mode} journey={journey} mode={mode} today={today} latest={latest} error={error}/>}
      <section id="transport-workspace" aria-label="Selected transport search" className="min-w-0 scroll-mt-24">
        {(mode==="flight"||mode==="kiwi")&&<>
          <nav aria-label="Flight search options" className="flex flex-wrap gap-2"><a href={transportMarketplaceHref("flight",journey)} aria-current={mode==="flight"?"page":undefined} className={action}>Search flights</a><a href={transportMarketplaceHref("kiwi",journey)} aria-current={mode==="kiwi"?"page":undefined} className={action}>More flight options</a><Link href="/flights" className={action}>Full flight marketplace <ArrowRight size={15}/></Link></nav>
          {mode==="flight"?<FlightPartnerComparison query={flightQuery} surface="web"/>:<KiwiFlightResults returnPath="/transport" transportReturnHref={transportMarketplaceHref("flight",journey)}/>}
          {mode==="flight"&&<p className="text-xs text-[var(--text-soft)]">Select exact airports in the flight search. Results and fare comparison open in the existing flight marketplace.</p>}
        </>}
        {dedicated&&mode==="transfer"&&<TransferProviderWidgets initialWidget={initialTransfer} dedicated/>}
        {selectedPass?<section data-rail-pass={selectedPass.id} aria-label={selectedPass.name} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--gold)]">{selectedPass.region}</p><h2 className="mt-2 text-xl font-semibold">{selectedPass.name}</h2><p className="mt-2 text-sm text-[var(--text-soft)]">{selectedPass.note}</p><a href={railPassHandoffHref(selectedPass.id)} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn-gold mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl px-4 font-semibold">Check pass options <ArrowRight size={16}/></a><p className="mt-3 text-xs text-[var(--text-soft)]">Confirm validity, dates and final prices with the booking provider.</p></section>:(mode==="train"||mode==="bus"||mode==="ferry")?<ConnectedGroundWorkspace key={mode} mode={mode}/>:(mode==="pass"||mode==="transfer")&&<FlagshipTransportConsole key={mode} initialMode={mode} headingClass="" enableComparison fixedMode/>}
        {mode==="transfer"&&<>{!dedicated&&<TransferProviderWidgets/>}<AirportJourneyServices/></>}
        {mode==="cars"&&<>{dedicated?<TravelpayoutsCarWidget initialSupplier={initialCar} dedicated/>:<TravelpayoutsCarWidget/>}<Link href="/cars#rental-planner-heading" className={action+" mt-4"}>Rental checklist and booking guidance <ArrowRight size={15}/></Link></>}
        {mode==="cruise"&&<section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6"><h2 className="text-xl font-semibold">Find cruises and sailing experiences</h2><form method="GET" action="/cruises#cruise-options" className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_auto]"><label className="text-sm font-semibold">Destination or cruise name<input name="destination" type="search" maxLength={80} defaultValue={place} placeholder="Singapore, Mumbai, Goa..." className="mt-1 block min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]"/></label><button type="submit" className="gth-btn-gold min-h-12 px-4">Show cruises</button></form><p className="mt-3 text-xs text-[var(--text-soft)]">Open reviewed cruise options and confirm departure dates with the supplier.</p></section>}
        {(mode==="cars"||mode==="transfer"||mode==="kiwi")&&(journey.from||journey.to||journey.date)&&<p className="mt-3 text-sm text-[var(--text-soft)]">Your saved journey remains above. Confirm the pickup or travel dates, locations, travellers and currency inside this provider-owned tool; no undocumented prefill is applied.</p>}
      </section>
      {(mode==="train"||mode==="bus"||mode==="ferry"||mode==="cars"||mode==="transfer")&&<JourneyGallery mode={mode==="transfer"?"transfers":mode}/>}
      {!dedicated&&mode!=="train"&&mode!=="bus"&&mode!=="ferry"&&journey.from&&journey.to&&journey.date&&<section aria-label="Continue planning" className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6">
        <h2 className="text-xl font-semibold">Complete your journey{place?" in "+place:""}</h2>
        <p className="mt-2 text-sm text-[var(--text-soft)]">Continue with related services. Confirm local arrival, accommodation dates and booking details before paying.</p>
        <div className="mt-4 flex flex-wrap gap-2"><Link href={"/travel?"+hotelParams.toString()+"#travel-search"} className={action}><Hotel size={17}/> Find stays</Link><Link href={"/tours"+(toursParams.size?"?"+toursParams.toString():"")} className={action}><Compass size={17}/> Explore experiences</Link><a href={transportMarketplaceHref("transfer",journey)} className={action}><Route size={17}/> Airport pickups</a><a href={transportMarketplaceHref("cars",journey)} className={action}><CarFront size={17}/> Self-drive rental</a><Link href="/insurance" className={action}>Travel protection</Link></div>
      </section>}
      <p className="text-xs leading-6 text-[var(--text-soft)]">GTH PRO connects independent booking providers. Availability, pricing, payment and confirmation are supplied by the chosen provider. <Link href="/affiliate-disclosure" className="underline">Booking disclosure</Link>.</p>
    </div>
  <PartnerSpotlight placement="transport"/></main>;
}
