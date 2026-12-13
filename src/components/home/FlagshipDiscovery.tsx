import PhotoCredits, { type PhotoCredit } from "@/components/media/PhotoCredits";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { createMediaResolverSession } from "@/lib/media/mediaFactory";
import { resolveLocationPhoto } from "@/lib/media/locationMedia";
import DiscoveryRail from "./DiscoveryRail";

const picks = [
  { city: "Dubai", country: "AE", label: "Hotels", title: "Stay in Dubai", href: "/hotels?city=Dubai&country=AE" },
  { city: "Mumbai", country: "IN", label: "Property records", title: "Mumbai City", href: "/real-estate/registry?district=Mumbai%20City" },
  { city: "Mumbai", country: "IN", venue: "wankhede-stadium", label: "Match day", title: "Wankhede Stadium", href: "/stadiums/wankhede-stadium#match-day-plan" },
  { city: "Kolkata", country: "IN", label: "Tenders", title: "Search Kolkata notices", href: "/tender?q=Kolkata" },
  { city: "Bangkok", country: "TH", label: "Tours", title: "Explore Bangkok", href: "/tours?city=Bangkok" },
  { city: "Tokyo", country: "JP", label: "Hotels", title: "Stay in Tokyo", href: "/hotels?city=Tokyo&country=JP" },
  { city: "London", country: "GB", label: "City guide", title: "Discover London", href: "/destinations/london?country=United%20Kingdom" },
  { city: "Singapore", country: "SG", label: "Airport guide", title: "Singapore Changi", href: "/travel/airports/sin" },
];

export default function FlagshipDiscovery({ reserved }: { reserved: string[] }) {
  const media = createMediaResolverSession(reserved);
  const credits: PhotoCredit[] = [];
  const cards = picks.flatMap(pick => {
    const photo = resolveLocationPhoto(media, pick.href, pick);
    if (!photo) return [];
    const { credit } = photo;
    if (credit) credits.push(credit);
    return [
      <li key={pick.href} className="w-[78%] shrink-0 snap-start sm:w-[calc(50%_-_0.5rem)] lg:w-[calc(25%_-_0.75rem)]">
        <Link prefetch={false} href={pick.href}
          className="group relative isolate flex aspect-[3/2] items-end overflow-hidden rounded-2xl border border-[var(--flag-edge)] p-4 focus-visible:outline-offset-[-4px]!">
          <Image src={photo.url} fill unoptimized alt="" loading="lazy"
            title={credit && [credit.subject, credit.author, credit.license].join(" · ")}
            className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />
          <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[var(--flag-navy)] via-[var(--flag-navy)]/55 to-transparent" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-widest text-[var(--flag-gold)]">{pick.label}</span>
            <strong className="mt-1 block text-lg leading-tight text-[var(--text)]">{pick.title}</strong>
          </span>
          <ArrowUpRight className="shrink-0 text-[var(--flag-gold)]" aria-hidden />
        </Link>
      </li>,
    ];
  });
  return cards.length ? <DiscoveryRail credits={<PhotoCredits photos={credits} />}>{cards}</DiscoveryRail> : null;
}
