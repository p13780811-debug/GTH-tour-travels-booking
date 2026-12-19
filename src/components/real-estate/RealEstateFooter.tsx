import EstateAnalyticsConsent from "./EstateAnalyticsConsent"
import Link from "next/link"
import OfficialSocialLinks from "@/components/sections/OfficialSocialLinks"
import styles from "./Listing.module.css"

const portfolioUrl = "https://gth-pro-portfolio.pages.dev/"

// Single source of truth for real-estate footer navigation.

export default function RealEstateFooter() {
  return <footer className={`${styles.estateFooter} border-t border-[var(--border)] pt-10 pb-28 md:pb-10`}>
    <div className="gth-container px-[clamp(14px,2vw,24px)]">
      <div className="grid gap-8 md:grid-cols-3 lg:grid-cols-[1.35fr_1fr_1fr]">
        <div>
          <Link href="/real-estate" className="gold-text text-lg font-bold">GTH PRO Global Real Estate</Link>
          <p className="text-sm opacity-70 leading-7 mt-4">Discover property markets through recorded project data, reviewed marketplace inventory and clearly separated verification states.</p>
          <OfficialSocialLinks />
        </div>
        <nav aria-label="Real estate footer">
          <h2 className="font-bold mb-4">Property journey</h2>
          <div className="grid gap-4 text-sm">
            <Link href="/real-estate">Explore markets</Link>
            <Link href="/real-estate/worldwide">Worldwide property gateway</Link>
            <Link href="/real-estate/workspace">Private property workspace</Link>
            <Link href="/real-estate/market-intelligence">Recorded market evidence</Link>
            <Link href="/real-estate/saved">Saved & compare</Link>
            <Link href="/real-estate/post-property">Submit a property</Link>
            <Link href="/real-estate/profile">Your account</Link>
            <Link href="/real-estate/tools">Property tools</Link>
            <a href={portfolioUrl} target="_blank" rel="noopener noreferrer">GTH PRO portfolio <span className="sr-only">(opens in a new tab)</span></a>
          </div>
        </nav>
        <nav aria-label="Real estate legal links">
          <h2 className="font-bold mb-4">Trust & legal</h2>
          <ul className="grid gap-1 text-sm [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:underline">
            <li><Link href="/privacy-policy">Privacy policy</Link></li>
            <li><Link href="/privacy-policy#cookies">Cookies policy</Link></li>
            <li><Link href="/terms-and-conditions">Terms & conditions</Link></li>
            <li><Link href="/refund-policy">Booking refunds & cancellations</Link></li>
            <li><Link href="/affiliate-disclosure">Affiliate disclosure</Link></li>
            <li><Link href="/verification">Verification & transparency</Link></li>
            <li><Link href="/contact">Contact & report an issue</Link></li>
          </ul>
        </nav>
      </div>
      <section aria-labelledby="estate-footer-data" className="gth-glass mt-8 rounded-2xl border border-[var(--border)] px-4 py-3">
        <h2 id="estate-footer-data" className="font-semibold">Property data & privacy choices</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">A registry record does not confirm title, ownership, current pricing or availability. GTH review and registry registration are separate. Check documents and current details independently before making a decision.</p>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">Property enquiry forms ask for contact details so GTH PRO can respond to your request. See the <Link href="/privacy-policy" className="underline">privacy policy</Link> for information on data handling.</p>
        <EstateAnalyticsConsent />
      </section>
      <nav aria-label="GTH PRO ecosystem footer" className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link href="/" className="inline-flex min-h-11 items-center">GTH PRO home</Link>
        <Link href="/travel" className="inline-flex min-h-11 items-center">Tours & travels</Link>
        <Link href="/tender" className="inline-flex min-h-11 items-center">Tender opportunities</Link>
      </nav>
      <p className="text-xs opacity-70 mt-8 pt-6 border-t border-[var(--border)]">Property information does not replace legal, financial or technical due diligence. Market coverage varies with available sources and inventory.</p>
    </div>
  </footer>
}
