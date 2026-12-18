import { SITE_CONFIG } from "@/lib/site-config";
import { LEGACY_EDITORIAL } from "@/lib/media/mediaRegistry";
import { GTH_BRAND_KEYWORDS } from "@/lib/seo/brand-copy";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Globe2, Handshake, Plane, SearchCheck, ShieldCheck, Ticket } from "lucide-react";
const title = "About GTH PRO | Global Technical Hub";
export const metadata: Metadata = {
 title,
 description: "Learn how GTH PRO Global helps you compare travel options, research property, find public tenders and explore ticket sources for events worldwide.",
 keywords: GTH_BRAND_KEYWORDS,
 openGraph: {title, description: "Learn how GTH PRO Global helps you compare travel options, research property, find public tenders and explore ticket sources for events worldwide."},
 twitter: {card:"summary_large_image", title, description:"Learn how GTH PRO Global helps you compare travel options, research property, find public tenders and explore ticket sources for events worldwide.", images:[LEGACY_EDITORIAL.earthPoster]},
 alternates:{canonical:"/about"},
};
const divisions=[
 {title:"Travel discovery",Icon:Plane,href:"/travel",text:"Explore destinations, compare flights and stays, and find tours and transport for your trip."},
 {title:"Real estate",Icon:Building2,href:"/real-estate",text:"Browse property information, markets and project listings with clearly distinguished verification statuses."},
 {title:"Tender intelligence",Icon:SearchCheck,href:"/tender",text:"Find public tender notices, review the original documents and prepare your bid."},
 {title:"Worldwide tickets and events",Icon:Ticket,href:"/tickets",text:"Explore stadiums, concerts, theatre and attractions, with venue guides and links to ticket sources."}
];
export default function AboutPage(){return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
<section className="border-b border-[var(--border)] bg-[var(--card)]/60"><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
<p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[var(--gold)]"><Globe2 size={17}/> About Global Technical Hub</p>
<h1 className="mt-5 max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl">One ecosystem. Four connected fields.</h1>
<p className="mt-6 max-w-3xl text-base leading-8 text-[var(--text-soft)]">GTH PRO Global brings travel planning, property research, public tenders and event discovery together. Compare travel options, explore property records, prepare for a tender or find ticket sources for your next event.</p>
<div className="mt-8 flex flex-wrap gap-3"><Link href="/contact" className="gth-btn-gold inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-semibold">Contact GTH PRO <ArrowRight size={16}/></Link><Link href="/partners" className="inline-flex min-h-12 items-center rounded-xl border border-[var(--border)] px-5 font-semibold">Business partnerships</Link></div>
</div></section>
<section className="mx-auto max-w-6xl px-5 py-14 sm:px-8"><h2 className="text-3xl font-semibold">Explore the platform</h2><div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{divisions.map(({title,Icon,href,text})=><article key={title} className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6"><Icon className="text-[var(--gold)]" size={28}/><h3 className="mt-4 text-xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">{text}</p><Link href={href} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--gold)]">Explore <ArrowRight size={16}/></Link></article>)}</div></section>
<section className="border-y border-[var(--border)] bg-[var(--card)]/50"><div className="mx-auto max-w-6xl px-5 py-12 sm:px-8"><h2 className="flex items-center gap-2 text-2xl font-semibold"><ShieldCheck className="text-[var(--gold)]"/> How we work</h2><p className="mt-4 max-w-4xl text-sm leading-8 text-[var(--text-soft)]">Our guides and research tools help you compare options and check the original sources. When you book with a partner, that partner confirms the price and availability and handles payment, changes and refunds. For tenders, always check the issuing authority's rules before applying.</p><p className="mt-4 text-sm text-[var(--text-soft)]">For business verification, partnership requests or enquiries, use our official <Link href="/contact" className="font-semibold text-[var(--gold)] underline">contact page</Link>. We do not publish unverified registration numbers, awards or certifications.</p><p className="mt-5 text-sm leading-7 text-[var(--text-soft)]">Business enquiries: <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-semibold text-[var(--gold)] underline">{SITE_CONFIG.supportEmail}</a> · <Link href="/real-estate/portfolio" className="font-semibold text-[var(--gold)] underline">View GTH PRO portfolio</Link>.</p></div></section>
<section className="mx-auto max-w-6xl px-5 py-12 sm:px-8" aria-labelledby="official-verification"><h2 id="official-verification" className="text-2xl font-semibold">The platform behind the discovery experience</h2><p className="mt-4 max-w-4xl text-sm leading-8 text-[var(--text-soft)]">Use destination guides, public property records and published tender notices to plan your next step. Our verification page explains where information comes from, how travel bookings work and how to confirm you're on the official GTH PRO website.</p><p className="mt-4 max-w-4xl text-sm leading-8 text-[var(--text-soft)]">Our large-scale OpenStreetMap attraction directory comprises community-mapped source records, not confirmed tickets or governmental endorsements. Its pages are generated on request and publication eligibility is evaluated separately. Public information about our services is kept separate from private systems and administrative controls.</p><Link href="/verification" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--gold)] underline">Read official website verification and provider transparency <ArrowRight size={16}/></Link></section>
<section className="border-y border-[var(--border)] bg-[var(--card)]/50">
<div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
<h2 className="text-2xl font-semibold">Research and planning tools</h2>
<p className="mt-4 max-w-4xl text-sm leading-8 text-[var(--text-soft)]">Use property research and buyer calculators, review public tenders and plan bid documents, or find stadium and event guides before choosing where to book.</p>
<div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
<Link href="/real-estate/tools" className="text-[var(--gold)] underline">Buyer planning tools <ArrowRight size={15} className="inline"/></Link>
<Link href="/tender/services" className="text-[var(--gold)] underline">Tender services <ArrowRight size={15} className="inline"/></Link>
<Link href="/tickets" className="text-[var(--gold)] underline">Ticket research <ArrowRight size={15} className="inline"/></Link>
<Link href="/system" className="text-[var(--gold)] underline">How GTH PRO works <ArrowRight size={15} className="inline"/></Link>
</div>
</div></section>
<section data-nosnippet="" className="mx-auto max-w-6xl px-5 py-12 sm:px-8"><p className="flex items-center gap-2 font-semibold"><Handshake className="text-[var(--gold)]"/> Transparency and business relationships</p><p className="mt-3 text-sm leading-7 text-[var(--text-soft)]">GTH PRO is a digital initiative of Etios Profession. We may earn a commission from eligible affiliate links. A featured link does not imply an exclusive agency or an individual partnership. GTH PRO is not a carrier, hotel operator or public procurement authority.</p><Link href="/affiliate-disclosure" className="mt-4 inline-flex items-center gap-2 font-semibold text-[var(--gold)]">Read affiliate disclosure <ArrowRight size={16}/></Link></section>
</main>}
