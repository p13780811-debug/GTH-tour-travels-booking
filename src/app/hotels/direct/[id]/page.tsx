import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {directProperty,directStay,directStayQuery,directMarketplaceHref,directPropertyBookingHref,directPropertyOtaHref} from "@/lib/travel/direct-property-marketplace";
import {getOwnerDirectProperty} from "@/lib/travel/owner-direct-properties-server";
import {ownerDirectBookingHref} from "@/lib/travel/owner-direct-checkout";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Direct property booking preview | GTH PRO",robots:{index:false,follow:false}};
type Props={params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function DirectPropertyPage({params,searchParams}:Props){
 const {id}=await params,pilot=directProperty(id),owner=pilot?null:await getOwnerDirectProperty(id),property=pilot??owner;if(!property)notFound();
 const q=new URLSearchParams();
 for(const [k,v] of Object.entries(await searchParams)){if(typeof v==="string")q.append(k,v);else if(Array.isArray(v))for(const item of v)q.append(k,item);}
 const selected=directStayQuery(directStay(q)).toString(),suffix=selected?"?"+selected:"";
 const stay=directStay(q),direct=owner?ownerDirectBookingHref(owner.config,q):directPropertyBookingHref(id,q),ota=owner?"/hotels/stay/"+encodeURIComponent(id)+suffix:directPropertyOtaHref(id,q);
 const field="mt-2 block min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]";
 return <main className="mx-auto min-h-screen max-w-5xl px-4 py-8 text-[var(--text)] sm:px-6 md:py-12">
  <Link href={directMarketplaceHref(q)} className="gth-btn inline-flex min-h-11 items-center px-4">Back to direct property marketplace</Link>
  <article className="gth-glass mt-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-8">
   <header data-travel-hero="true"><p className="text-sm text-[var(--text-soft)]">GTH PRO · {pilot?"Direct booking pilot · Demo only":"Reviewed direct property"}</p><h1 className="mt-2 text-3xl font-semibold md:text-4xl">{property.name}</h1><p className="mt-2 text-sm">{property.city}, {property.country} · {property.category}</p></header>
   <section className="mt-6" aria-labelledby="direct-stay-heading"><h2 id="direct-stay-heading" className="text-xl font-semibold">Plan your stay</h2>
    <form method="GET" className="mt-4 grid gap-3 sm:grid-cols-2">
     {pilot&&q.getAll("directPreview").length===1&&q.get("directPreview")==="1"&&<input type="hidden" name="directPreview" value="1"/>}
     {stay.currency&&<input type="hidden" name="currency" value={stay.currency}/>}
     <label className="text-sm font-medium">Check-in<input name="checkin" type="date" defaultValue={stay.checkin??""} className={field}/></label>
     <label className="text-sm font-medium">Check-out<input name="checkout" type="date" defaultValue={stay.checkout??""} className={field}/></label>
     <label className="text-sm font-medium">Adults<input name="adults" type="number" min="0" max="40" step="1" defaultValue={stay.adults??""} className={field}/></label>
     <label className="text-sm font-medium">Children<input name="children" type="number" min="0" max="40" step="1" defaultValue={stay.children??""} className={field}/></label>
     <button type="submit" className="gth-btn inline-flex min-h-12 items-center justify-center rounded-xl px-4 sm:col-span-2">Apply selected dates and guests</button>
    </form><p className="mt-2 text-xs text-[var(--text-soft)]">Apply selections before continuing. The property confirms availability, prices and terms.</p>
   </section>
   <section aria-label="Booking options" className="mt-6 grid gap-3 sm:grid-cols-2">
    {direct&&<div className="min-w-0 rounded-xl border border-[var(--border)] p-4"><h2 className="font-semibold">Direct property booking</h2><p className="mt-2 text-sm text-[var(--text-soft)]">Independent of third-party room availability. {pilot?"Demo reference only; ":""}Commercial tracking is inactive.</p><a data-testid="direct-property-booking" href={direct} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer" className="gth-btn gth-btn-gold mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-center text-sm font-semibold">Book Direct with Property</a></div>}
    {ota&&<div className="min-w-0 rounded-xl border border-[var(--border)] p-4"><h2 className="font-semibold">Existing booking network</h2><p className="mt-2 text-sm text-[var(--text-soft)]">{owner?"See the published GTH property profile and existing booking options.":"Check the existing supplier listing separately. Availability has not been checked here."}</p><a href={ota} target="_blank" rel="noopener noreferrer" className="gth-btn mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-center text-sm font-semibold">See rooms &amp; availability</a></div>}
   </section>
  </article>
 </main>;
}
