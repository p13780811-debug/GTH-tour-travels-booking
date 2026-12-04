import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {Suspense} from "react";
import Link from "next/link";
import {ArrowUpRight,Ticket} from "lucide-react";
import AppHotelDiscovery from "./AppHotelDiscovery";
import AppAreaPrompt from "./AppAreaPrompt";
import AppSupplierExperienceCard from "./AppSupplierExperienceCard";
import {parseTourFilters} from "@/lib/tours/discovery";
import {getSupplierCatalog} from "@/lib/tours/supplier-catalog";
import {uniqueSupplierProducts,type SupplierProduct} from "@/lib/tours/supplier-products";
import {countryLabel} from "@/lib/tender/localization";
import {preferredCurrencyForCountry} from "@/lib/router/edgeGeoAutoDetect";
import type {AppArea} from "@/lib/mobile/app-area";

/** Same budgeted 24-hour free-content reader as the Hotels page. No fixed
 * Mumbai widget or speculative room-rate request on the ecosystem Home. The
 * existing genuine search/SDK and White Label booking remain on /app/hotels. */
function HotelStays({area}:{area:AppArea}){
 const params=new URLSearchParams({view:"booking",...(area.country?{country:area.country}:{}),...(area.city?{city:area.city}:{})});
 return <section aria-labelledby="app-supplier-hotels" className="mx-auto w-full max-w-7xl py-5">
  <div className="flex items-end justify-between gap-3 px-4 sm:px-6"><div><h2 id="app-supplier-hotels" className="text-lg font-semibold">{area.city?"Stays around "+area.city:area.country?"Stays in "+countryLabel(area.country,"en"):"Discover stays near you"}</h2><p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">Supplier hotel profiles first. Choose dates to confirm available rooms and the final total.</p></div><Link href={"/app/hotels?"+params} prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold">Find stays<ArrowUpRight size={15} aria-hidden="true"/></Link></div>
  <div role="region" aria-label="GTH Worldwide Stays hotel cards"><AppHotelDiscovery/></div>
 </section>;
}
function TourCardRail({items}:{items:SupplierProduct[]}){
 const media=createMediaResolverSession();
 return <div role="region" aria-label="Original supplier tours and activities — swipe horizontally" tabIndex={0} className="mt-3 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain touch-auto px-4 pb-4 sm:px-6">{items.map(item=><div key={item.provider+":"+item.id} className="w-[77vw] max-w-[285px] shrink-0 snap-start sm:w-[270px]"><AppSupplierExperienceCard product={item} displayImage={media.claimExisting("supplier:"+item.provider+":"+item.id,[item.image])}/></div>)}</div>;
}
/** Existing API/cache/normalizer, scoped to the current exact city+country.
 * Unavailable local data stays empty; no unrelated fixed city is substituted. */
async function SupplierExperiences({area,filters}:{area:AppArea;filters:Record<string,unknown>}){
 if(!area.country||!area.city)return <AppAreaPrompt/>;
 const selected=parseTourFilters({city:area.city,currency:filters.currency??preferredCurrencyForCountry(area.country),maxPrice:filters.maxPrice,sort:filters.maxPrice?"price":"name"});
 if(!selected.ok)return <p role="alert" className="mx-4 mt-3 text-sm">Choose one valid experience price and currency filter.</p>;
 const currency=selected.filters.currency,country=countryLabel(area.country,"en");
 const [tours,activities]=await Promise.all([
  getSupplierCatalog({...selected.filters,page:String(selected.filters.page),city:area.city,currency},"/tours",country),
  getSupplierCatalog({...selected.filters,page:String(selected.filters.page),city:area.city,currency},"/activities",country),
 ]);
 const products=uniqueSupplierProducts([...tours.items,...activities.items]).slice(0,10);
 if(products.length)return <><p data-source-count className="mt-2 px-4 text-xs text-[var(--text-soft)] sm:px-6">{products.length} original supplier product previews in {area.city} · supplier-listed prices, not live date availability</p><TourCardRail items={products}/></>;
 return <div className="mx-4 mt-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><p className="text-xs leading-5 text-[var(--text-soft)]">Original supplier offers for {area.city} could not be confirmed from this catalogue. Other connected providers may have matching products.</p><Link href={"/app/services/tours?"+new URLSearchParams({q:area.city})} prefetch={false} className="gth-btn mt-3 inline-flex min-h-11 items-center px-3 text-xs font-semibold">Explore city experiences</Link></div>;
}
export default function MobileSupplierShowcase({area,filters={}}:{area:AppArea;filters?:Record<string,unknown>}){
 return <div className="min-w-0"><HotelStays area={area}/><section aria-labelledby="app-supplier-tours" className="mx-auto w-full max-w-7xl py-5"><div className="flex items-end justify-between gap-3 px-4 sm:px-6"><div><p className="inline-flex items-center gap-2 text-[11px] text-[var(--text-soft)]"><Ticket size={15} aria-hidden="true"/>Original supplier experiences</p><h2 id="app-supplier-tours" className="mt-1 text-lg font-semibold">Tours &amp; activities{area.city?" · "+area.city:""}</h2></div><Link href={"/app/services/tours"+(area.city?"?"+new URLSearchParams({q:area.city}):"")} prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold">Explore all<ArrowUpRight size={15} aria-hidden="true"/></Link></div><Suspense fallback={<p role="status" className="mx-4 mt-3 rounded-xl border border-[var(--border)] p-4 text-xs text-[var(--text-soft)]">Checking this city’s cached supplier catalogue…</p>}><SupplierExperiences area={area} filters={filters}/></Suspense></section></div>;
}
