import AppMonogram from "./AppMonogram";
import Link from "next/link";
import AppDisplayPicker from "./AppDisplayPicker";
import ThemeToggle from "@/components/ThemeToggle";
import {APP_HEADER_CONTROLS} from "@/lib/mobile/presentation";
/** App-only vector identity; the public website keeps its approved logo. */
export default function MobileAppHeader(){
 return <header data-marketplace-header="true" className="gth-app-header sticky top-0 z-40 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-1 text-[var(--text)]">
   <Link href="/app" aria-label="GTH PRO Home" className="gth-app-brand flex min-h-11 min-w-0 items-center gap-2">
    <AppMonogram/>
   </Link>
   <nav aria-label="Desktop app sections" className="hidden items-center gap-4 text-xs font-semibold md:flex">{[["/app","Explore"],["/app/hotels","Hotels"],["/app/flights","Flights"],["/app/services/stadiums","Stadiums"],["/app/property","Real Estate"],["/app/tenders","Tenders"]].map(([href,label])=><Link key={href} href={href} prefetch={false} className="inline-flex min-h-11 items-center">{label}</Link>)}</nav>
   <div className={"gth-app-header-actions flex shrink-0 items-center gap-2 "+APP_HEADER_CONTROLS}>
    <ThemeToggle/>
    <AppDisplayPicker/>
   </div>
  </header>;
}
