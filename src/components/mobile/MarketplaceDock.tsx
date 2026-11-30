import Link from "next/link";
import { Compass, Home, Search, Tag, Ticket } from "lucide-react";

export default function MarketplaceDock({ app }: { app: boolean }) {
  const items = [
    { label: "Home", href: app ? "/app" : "/", Icon: Home },
    { label: "Search", href: "#marketplace-search", Icon: Search },
    { label: "Deals", href: "#marketplace-deals", Icon: Tag },
    { label: "Tickets", href: app ? "/app/services/tickets" : "/tickets", Icon: Ticket },
    { label: "Explore", href: app ? "/app/explore" : "/mega-aggregator", Icon: Compass },
  ];
  return <nav aria-label={app ? "GTH PRO app navigation" : "Marketplace shortcuts"}
    className="gth-glass fixed inset-x-0 bottom-0 z-[180] border-t border-[var(--border)] bg-[var(--card)] pb-[env(safe-area-inset-bottom,0px)] text-[var(--text)] backdrop-blur-xl md:hidden">
    <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
      {items.map(({ label, href, Icon }) => <Link key={label} href={href} aria-current={label === "Home" ? "page" : undefined} prefetch={false}
        className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
        <Icon size={19} aria-hidden="true" />{label}
      </Link>)}
    </div>
  </nav>;
}
