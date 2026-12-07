import type {Metadata} from "next";
import Link from "next/link";
import {directProperties,directStay,directStayQuery} from "@/lib/travel/direct-property-marketplace";
import {listOwnerDirectProperties} from "@/lib/travel/owner-direct-properties-server";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Direct property marketplace | GTH PRO",robots:{index:false,follow:false}};
export default async function DirectMarketplace({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=new URLSearchParams();for(const [key,value] of Object.entries(await searchParams)){if(typeof value==="string")q.append(key,value);else if(Array.isArray(value))for(const item of value)q.append(key,item);}
 const selected=directStayQuery(directStay(q)).toString(),suffix=selected?"?"+selected:"";
 const owners=await listOwnerDirectProperties();
 return <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 text-[var(--text)] sm:px-6">
  <Link href="/hotels" className="gth-btn inline-flex min-h-11 items-center px-4">Back to hotels</Link>
  <header data-travel-hero="true" className="mt-6"><p className="text-sm text-[var(--text-soft)]">GTH PRO · Reviewed property pilot</p><h1 className="mt-2 text-3xl font-semibold md:text-4xl">Direct Property Marketplace</h1><p className="mt-3 max-w-2xl text-sm text-[var(--text-soft)]">Explore reviewed direct booking connections. Pilot listings use demo references and do not confirm room inventory or prices.</p></header>
  <section aria-label="Direct properties" className="mt-6 grid gap-4 sm:grid-cols-2">{[...directProperties(),...owners].map(p=><article key={p.id} className="gth-glass rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"><p className="text-xs text-[var(--text-soft)]">{p.city}, {p.country} · {p.category}</p><h2 className="mt-2 text-xl font-semibold">{p.name}</h2><Link href={"/hotels/direct/"+encodeURIComponent(p.id)+suffix} className="gth-btn gth-btn-gold mt-4 inline-flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold">View property and booking options</Link></article>)}</section>
  <aside className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5"><h2 className="text-lg font-semibold">Own or manage a property?</h2><p className="mt-2 text-sm text-[var(--text-soft)]">Submit your property through the existing owner review process. Direct checkout connections require separate verification before publication.</p><Link href="/hotels/list-your-property" className="gth-btn mt-4 inline-flex min-h-11 items-center px-4">List your property</Link></aside>
 </main>;
}
