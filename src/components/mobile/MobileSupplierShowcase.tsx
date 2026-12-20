import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {Suspense} from "react";
import Link from "next/link";
import {ArrowUpRight,Ticket} from "lucide-react";
import AppHotelDiscovery from "./AppHotelDiscovery";
import AppAreaPrompt from "./AppAreaPrompt";
import AppSupplierExperienceCard from "./AppSupplierExperienceCard";
import {parseTourFilters} from "@/lib/tours/discovery";
import {getSupplierCatalog} from "@/lib/tours/supplier-catalog";
import type {SupplierProduct} from "@/lib/tours/supplier-products";
import {appExperienceDiscoveryHref,appExperiencePartnerLinks,findAppExperienceProducts} from "@/lib/mobile/app-experience-scope";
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
 return <div role="region" aria-label="Original supplier tours and activities — swipe horizontally" tabIndex={0} className="mt-3 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain touch-auto px-4 pb-4 sm:px-6">{items.map(item=><div key={item.provider+":"+item.id} className="w-[77vw] max-w-[285px] shrink-0 snap-start sm:w-[270px]"><AppSupplierExperienceCard product={item} displayImage={media.claimExisting("supplier:"+item.provider+":"+item.id,[item.image])}/></div>)}</div>;
}
/** Use the existing bounded catalogue reader. The selected town is not relabelled. */
async function SupplierExperiences({area,filters}:{area:AppArea;filters:Record<string,unknown>}){
 if(!area.country)return <AppAreaPrompt/>;
 const country=countryLabel(area.country,"en");
 const scope={country:area.country,city:area.city||""};
 const selected=parseTourFilters({city:scope.city,currency:filters.currency??preferredCurrencyForCountry(area.country),maxPrice:filters.maxPrice,sort:filters.maxPrice?"price":"name"});
 if(!selected.ok)return <p role="alert" className="mx-4 mt-3 text-sm">Choose one valid experience price and currency filter.</p>;
 const result=scope.city?await findAppExperienceProducts(scope,country,async city=>{
  const batches=await Promise.allSettled([
   getSupplierCatalog({...selected.filters,page:String(selected.filters.page),city},"/tours",country),
   getSupplierCatalog({...selected.filters,page:String(selected.filters.page),city},"/activities",country),
  ]);
  return batches.map(item=>item.status==="fulfilled"?item.value:{status:"unavailable" as const,items:[]});
 }):{items:[],city:null,nearby:null,status:[]};
 const exact=result.status[0];
 const near=result.status[1];
 const coverageNote=(status:typeof exact,nearby=false)=>{
  if(!status)return null;
  const place=(nearby?"nearby ":"")+status.city;
  if(status.coverage==="partial")return `Some supplier previews for ${place} could not be checked. These are not complete results.`;
  if(status.coverage==="unavailable")return `The catalogue for ${place} could not be checked right now.`;
  if(status.coverage==="empty")return `No original supplier previews in ${place} match these filters.`;
  return null;
 };
 const localityNote=coverageNote(exact);
 const nearbyNote=coverageNote(near,true);
 if(result.items.length)return <>
  {localityNote&&<p className="mt-2 px-4 text-xs text-[var(--text-soft)] sm:px-6">{localityNote}</p>}
  {nearbyNote&&<p className="mt-2 px-4 text-xs text-[var(--text-soft)] sm:px-6">{nearbyNote}</p>}
  <p data-source-count className="mt-2 px-4 text-xs text-[var(--text-soft)] sm:px-6">{result.city!==scope.city?"Nearby city: ":""}{result.city} · {result.items.length} original supplier product previews · supplier-listed prices, not live date availability</p>
  <TourCardRail items={result.items}/>
 </>;
 const destination=result.nearby||scope.city;
 const gthHref=destination?appExperienceDiscoveryHref(destination,selected.filters):null;
 const partner=appExperiencePartnerLinks(scope,result.nearby,country);
 return <div className="mx-4 mt-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
  {localityNote&&<p className="text-xs leading-5 text-[var(--text-soft)]">{localityNote}</p>}
  {nearbyNote&&<p className="text-xs leading-5 text-[var(--text-soft)]">{nearbyNote}</p>}
  <p className="text-xs leading-5 text-[var(--text-soft)]">Partner discovery links do not confirm availability or carry price, date or party filters. Check the final options on the provider site.</p>
  <div className="mt-3 flex flex-wrap gap-2">
   {partner.city&&<a href={partner.city} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex min-h-11 items-center px-3 text-xs font-semibold">Explore {result.nearby?"nearby ":""}Kolkata experiences on Klook</a>}
   {gthHref&&<Link href={gthHref} prefetch={false} className="gth-btn inline-flex min-h-11 items-center px-3 text-xs font-semibold">Explore {destination} experiences on GTH PRO</Link>}
   {partner.country&&<a href={partner.country} target="_blank" rel="noopener noreferrer sponsored" className="gth-btn inline-flex min-h-11 items-center px-3 text-xs font-semibold">{country} experiences · country search on Klook</a>}
  </div>
 </div>;
}
export default function MobileSupplierShowcase({area,filters={}}:{area:AppArea;filters?:Record<string,unknown>}){
 return <div className="min-w-0"><HotelStays area={area}/><section aria-labelledby="app-supplier-tours" className="mx-auto w-full max-w-7xl py-5"><div className="flex items-end justify-between gap-3 px-4 sm:px-6"><div><p className="inline-flex items-center gap-2 text-[11px] text-[var(--text-soft)]"><Ticket size={15} aria-hidden="true"/>Original supplier experiences</p><h2 id="app-supplier-tours" className="mt-1 text-lg font-semibold">Tours &amp; activities{area.city?" · "+area.city:""}</h2></div><Link href={"/app/services/tours"+(area.city?"?"+new URLSearchParams({q:area.city}):"")} prefetch={false} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold">Explore all<ArrowUpRight size={15} aria-hidden="true"/></Link></div><Suspense fallback={<p role="status" className="mx-4 mt-3 rounded-xl border border-[var(--border)] p-4 text-xs text-[var(--text-soft)]">Checking this city’s cached supplier catalogue…</p>}><SupplierExperiences area={area} filters={filters}/></Suspense></section></div>;
}
