import Link from "next/link";
import { ArrowUpRight, ClipboardList, FileUp, Mic, ShieldCheck } from "lucide-react";
import HeroMedia, { HeroPhotoCredits } from "@/components/real-estate/HeroMedia";

const officialMahaRERA = "https://maharera.maharashtra.gov.in/projects-search-result";

export default function RealEstateIntake() {
  return <main className="gth-container pb-16 pt-4">
    <section aria-labelledby="estate-heading" className="gth-glass overflow-hidden rounded-3xl border border-[var(--border)]">
      <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="gold-text text-xs font-semibold">GTH PRO Real Estate · Mumbai &amp; MMR</p>
          <h1 id="estate-heading" className="mt-2 max-w-3xl text-[clamp(1.8rem,5vw,3.65rem)] font-bold leading-tight">Submit your property for review</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)] sm:text-base">For promoters, authorized brokers and property owners. Send your unit details for review and track the status in your account. Nothing is automatically published.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/real-estate/post-property" className="gth-btn-gold inline-flex min-h-11 items-center justify-center rounded-xl px-5 font-semibold">Submit property</Link>
          <Link href="/real-estate/profile" className="gth-btn inline-flex min-h-11 items-center justify-center rounded-xl px-4">Track submission</Link>
        </div>
      </div>
      <HeroMedia />
    </section>
    <HeroPhotoCredits />
    <section aria-labelledby="intake-heading" className="mt-6">
      <h2 id="intake-heading" className="text-2xl font-bold">Choose how to submit</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Link href="/real-estate/post-property#property-details" className="gth-glass block rounded-2xl border border-[var(--border)] p-4"><ClipboardList aria-hidden="true"/><h3 className="mt-3 font-semibold">Enter unit details</h3><p className="mt-1 text-sm text-[var(--text-muted)]">Project, location, unit type, area, asking price and your role.</p></Link>
        <Link href="/real-estate/post-property#property-details" className="gth-glass block rounded-2xl border border-[var(--border)] p-4"><Mic aria-hidden="true"/><h3 className="mt-3 font-semibold">Speak or paste</h3><p className="mt-1 text-sm text-[var(--text-muted)]">Use the form assistant, then check each suggested field.</p></Link>
        <Link href="/real-estate/post-property#bulk-intake" className="gth-glass block rounded-2xl border border-[var(--border)] p-4"><FileUp aria-hidden="true"/><h3 className="mt-3 font-semibold">Bulk document intake</h3><p className="mt-1 text-sm text-[var(--text-muted)]">Review the extracted units before submitting them together.</p></Link>
      </div>
      <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]"><ShieldCheck className="mr-1 inline-block align-text-bottom" size={16} aria-hidden="true"/> Keep the project registration number and your authority to list handy where applicable. For original project photographs, use the <Link href="/real-estate/claim-project" className="underline">private project claim</Link> process.</p>
    </section>
    <section aria-labelledby="buyer-heading" className="gth-glass mt-7 rounded-2xl border border-[var(--border)] p-5">
      <h2 id="buyer-heading" className="text-xl font-bold">Research and planning</h2>
      <p className="mt-2 text-sm text-[var(--text-muted)]">Reviewed inventory is not shown here yet. Check a project's registration directly on the official portal, or estimate repayments with your own figures.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={officialMahaRERA} target="_blank" rel="noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4">Search on official MahaRERA <ArrowUpRight size={16} aria-hidden="true"/></a>
        <Link href="/real-estate/tools#monthly-repayment" className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">EMI &amp; planning tools</Link>
      </div>
    </section>
  </main>
}
