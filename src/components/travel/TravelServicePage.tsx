import {createMediaResolverSession,type MediaResolverSession} from "@/lib/media/mediaFactory";
import MediaCredits from "@/components/media/MediaCredits";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Bus, Car, Compass, Hotel, Plane, ShieldCheck, Train, Ship } from "lucide-react";

type Partner = { name: string; url: string; description: string; actionLabel?: string };
type Props = {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  whatToCheck: string[];
  partners?: Partner[];
  noLiveDataNotice?: string;
  children?: ReactNode;
  mediaSession?:MediaResolverSession;
  /** Flight-like full-width search layout for GTH PRO Bus & Train only. */
  searchFirstLayout?: boolean;
};

export default function TravelServicePage({
  eyebrow,
  title,
  description,
  image,
  whatToCheck,
  partners = [],
  noLiveDataNotice,
  children,
  searchFirstLayout = false,
  mediaSession,
}: Props) {
  const session=mediaSession??createMediaResolverSession();
  const category=/transfer|pickup/i.test(title)?"transfers":"insurance";
  const hero=session.resolveFor("service:hero",{slug:title+":hero",category,existingEditorial:[image],alt:title});
  const mobile=session.resolveFor("service:mobile",{slug:title+":mobile",category,existingEditorial:[image],alt:title});
  const travelLinks = [
    { name: "Flights", href: "/flights", Icon: Plane },
    { name: "Hotels", href: "/hotels", Icon: Hotel },
    { name: "Tours & Activities", href: "/activities", Icon: Compass },
    { name: "Travel guides", href: "/guides", Icon: BookOpen },
    { name: "Bus", href: "/bus", Icon: Bus },
    { name: "Train", href: "/train", Icon: Train },
    { name: "Ferry", href: "/ferry", Icon: Ship },
    { name: "Airport transfers", href: "/transfers", Icon: Car },
    { name: "Car rentals", href: "/cars", Icon: Car },
  ];

  return (
    <main className={searchFirstLayout
      ? "min-h-screen min-w-0 overflow-x-hidden bg-[var(--bg)] text-[var(--text)]"
      : "min-h-screen bg-[var(--bg)] text-[var(--text)]"}>
      <section className="relative isolate overflow-hidden border-b border-[var(--border)]" data-travel-hero="true">
        {hero&&<Image src={hero.url} alt="" fill priority sizes="100vw" className="absolute inset-0 -z-20 hidden object-cover opacity-25 sm:block" />}
        <div className="absolute inset-0 -z-10 bg-[var(--bg)]/75" />
        <div className={searchFirstLayout
          ? "mx-auto w-full max-w-7xl px-4 py-2 sm:px-6 sm:py-12 lg:py-14"
          : "mx-auto max-w-7xl px-4 py-3 sm:py-16 md:px-6 md:py-24"}>
          <p className="hidden sm:block text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-soft)]">{eyebrow}</p>
          <h1 className="mt-1 max-w-4xl text-[clamp(1.65rem,6.4vw,3.25rem)] font-bold leading-[1.12] tracking-tight sm:mt-4">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-soft)] sm:mt-5 md:text-base">{description}</p>
          {(mobile??hero)&&<div className="relative my-3 aspect-[16/9] max-h-64 overflow-hidden rounded-2xl border border-[var(--border)] sm:hidden"><Image src={(mobile??hero)!.url} alt={(mobile??hero)!.alt} fill sizes="100vw" className="object-cover"/><span className="absolute right-2 top-2 rounded bg-[var(--bg)] px-2 py-1 text-[10px] text-[var(--text)]">Representative visual</span></div>}

        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6"><MediaCredits selections={[hero,mobile]}/></div>
      <TravelSectionNav />

      <div className={searchFirstLayout
        ? "mx-auto w-full max-w-7xl min-w-0 px-4 pb-16 pt-2 sm:px-6 sm:pt-9"
        : "mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-3 sm:py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_310px]"}>
        <section className={searchFirstLayout ? "w-full min-w-0" : undefined}>
          {children}
          {noLiveDataNotice && (
            <p role="status" className="gth-glass mt-6 max-w-3xl rounded-2xl border border-[var(--border)] p-5 text-sm leading-6">
              {noLiveDataNotice}
            </p>
          )}
          <h2 className="text-2xl font-bold">What to check before booking</h2>
          <ul className="mt-5 space-y-3">
            {whatToCheck.map((item) => (
              <li key={item} className="gth-glass flex items-start gap-3 rounded-xl border border-[var(--border)] p-4 text-sm leading-6">
                <ShieldCheck size={18} className="mt-1 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <h2 className="mt-12 text-2xl font-bold">Booking & provider information</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--text-soft)]">
            GTH PRO is a discovery and referral website for these services. It does not confirm
            transport seats, issue tickets, process partner payments or provide insurance coverage.
            Partner eligibility, pricing, availability, booking support and refunds must be confirmed
            on the provider's own site.
          </p>
          {partners.length ? (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {partners.map((partner) => (
                <article key={partner.url} className="gth-glass rounded-2xl border border-[var(--border)] p-5">
                  <h3 className="font-bold">{partner.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">{partner.description}</p>
                  <a href={partner.url} target="_blank" rel="noopener noreferrer sponsored"
                    className="gth-btn-gold mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">
                    {partner.actionLabel ?? "Open official provider"} <ArrowUpRight size={16} />
                  </a>
                </article>
              ))}
            </div>
          ) : !searchFirstLayout ? (
            <div className="gth-glass mt-5 rounded-2xl border border-[var(--border)] p-5 text-sm text-[var(--text-soft)]">
              No verified live supplier connection is configured for this service. We are not displaying artificial seats, prices or availability.
            </div>
          ) : null}
        </section>

        {!searchFirstLayout && <aside className="self-start lg:sticky lg:top-24">
          <div className="gth-glass rounded-2xl border border-[var(--border)] p-5">
            <h2 className="mb-4 font-bold">Keep planning your trip</h2>
            <nav aria-label="Travel services" className="space-y-2">
              {travelLinks.map(({ name, href, Icon }) => (
                <Link key={href} href={href} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-3 text-sm">
                  <span className="inline-flex items-center gap-2"><Icon size={16} />{name}</span>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </nav>
          </div>
        </aside>}
      </div>
    </main>
  );
}
