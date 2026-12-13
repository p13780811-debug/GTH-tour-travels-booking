import { SITE_CONFIG } from "@/lib/site-config";
import Link from "next/link";
import OfficialSocialLinks from "./OfficialSocialLinks";
import { ArrowUpRight, Globe2, ShieldCheck } from "lucide-react";

const columns = [
  { heading: "Travel", links: [
    ["Travel Homepage","/travel"], ["Flights","/flights"], ["Hotels","/hotels"],
    ["Tours & Activities","/tours"], ["Destinations","/destinations"],
    ["Transport","/transport"], ["Airport Transfers","/transfers"], ["Car Rentals","/cars"], ["Bus","/bus"], ["Rail","/train"], ["Ferries","/ferry"], ["Cruises","/cruises"]
  ] },
  { heading: "Real Estate", links: [
    ["Property Marketplace","/real-estate"], ["Explore Properties","/real-estate#property-search"],
    ["Submit Listing","/real-estate/post-property"], ["Property Tools","/real-estate/tools"],
  ] },
  { heading: "Tenders & Intelligence", links: [
    ["Tender Gateway","/tender"], ["Tender Readiness","/tender#readiness"],
    ["Travel Guides","/guides"], ["Editorial","/blog"],
  ] },
  { heading: "Tickets & Events", links: [
    ["Worldwide Ticket Finder","/tickets"],["Stadium & Venue Guides","/stadiums"],
    ["Sports Tickets","/tickets/sports"],["Concert Tickets","/tickets/concerts"],
    ["Ticket Buying Guides","/blog?category=Tickets#journal"],
  ] },
  { heading: "Company & Support", links: [
    ["About GTH PRO","/about"], ["How GTH PRO Works","/system"], ["Verification & Transparency","/verification"], ["Contact","/contact"], ["Travel Insurance","/insurance"],
    ["Privacy Policy","/privacy-policy"], ["Terms & Conditions","/terms-and-conditions"],
    ["Refund Policy","/refund-policy"], ["Affiliate Disclosure","/affiliate-disclosure"],
    ["Business Partners","/partners"],
    ["Partner & Developer Applications","/partners/apply"],
  ] },
] as const;

export default function EcosystemFooter() {
  return (
    <>
    <footer aria-label="GTH PRO ecosystem navigation" className="border-t border-[var(--border)] bg-[var(--card)]/65">
      <div data-nosnippet="" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-18">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-3 text-2xl font-bold tracking-[0.13em] text-[var(--text)]">
              <Globe2 size={27} className="text-[var(--gold)]" aria-hidden="true" /> GTH <span className="gold-text">PRO</span>
            </Link>
            <p className="mt-5 text-sm leading-7 text-[var(--text-soft)]">
              Global Technical Hub connects Travel, Real Estate, Tender Intelligence and worldwide ticket-source discovery in one ecosystem.
            </p>
            <OfficialSocialLinks />

          </div>
          <nav aria-label="Ecosystem footer links" className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 xl:grid-cols-5 bg-transparent! [box-shadow:none]! border-0! backdrop-filter-none! [-webkit-backdrop-filter:none]!">
            {columns.map(({heading,links})=>(
              <div key={heading}>
                <h2 className="text-sm font-semibold text-[var(--text)]">{heading}</h2>
                <ul className="mt-5 space-y-3">
                  {links.map(([label,href])=>(
                    <li key={href}>
                      <Link href={href} className="inline-flex min-h-8 items-center text-sm leading-6 text-[var(--text-soft)] transition-colors hover:text-[var(--text)]">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <section aria-labelledby="affiliate-booking-disclosure" className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
          <h2 id="affiliate-booking-disclosure" className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]"><ShieldCheck size={17} className="shrink-0 text-[var(--gold)]" aria-hidden="true"/> Affiliate &amp; Booking Disclosure</h2>
          <p className="mt-2 max-w-4xl text-xs leading-6 text-[var(--text-soft)]">Select travel services may be fulfilled by trusted global travel providers. GTH PRO may earn a referral commission at no extra cost to you. Review final prices, booking terms and cancellation policies before confirming a reservation. <Link href="/affiliate-disclosure" className="font-semibold underline underline-offset-2">Read our full disclosure.</Link></p>
        </section>
        <div className="mt-12 flex flex-col gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-soft)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} GTH PRO · Global Technical Hub</p>
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="break-all font-semibold text-[var(--text)] underline">{SITE_CONFIG.supportEmail}</a><Link href="/contact#ai-voice-team" className="inline-flex items-center gap-2 font-semibold text-[var(--text)]">Talk to our team <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
      </div>
    </footer>
    </>
  );
}
