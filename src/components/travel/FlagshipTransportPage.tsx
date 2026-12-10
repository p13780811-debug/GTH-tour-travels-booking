import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import MediaCredits from "@/components/media/MediaCredits";
import Link from "next/link";
import localFont from "next/font/local";
import {FlagshipTransportConsole,ConnectedGroundWorkspace} from "./TransportClientSurfaces";
import TransportRouteDiscovery from "./TransportRouteDiscovery";
import GroundTravelNav from "./GroundTravelNav";
import type { TransportConsoleMode } from "@/lib/travel/transport-console-data";

const heading = localFont({ src: "./fonts/cinzel-latin.woff2", weight: "400 900", display: "swap" });
const titles: Record<TransportConsoleMode,string> = {
  train:"The world by rail.",
  bus:"Better journeys by bus.",
  ferry:"Find your next crossing.",
  transfer:"Private transfers, planned.",
  pass:"Go further by rail.",
};

export default function FlagshipTransportPage({mode,title=titles[mode],enableComparison=mode==="bus",railOnly=false}:{mode:TransportConsoleMode;title?:string;enableComparison?:boolean;railOnly?:boolean}) {
  const mediaSession=createMediaResolverSession();
  const photo=mediaSession.resolve({slug:"transport:"+mode,category:mode==="pass"?"train":mode==="transfer"?"transfers":mode,alt:title});
  return <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
    <div className="mx-auto w-full max-w-7xl min-w-0 px-4 pb-16 sm:px-6">
      <nav aria-label="Transport page navigation" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border)] py-3 text-sm">
        <Link href="/travel" className="inline-flex min-h-10 items-center text-[var(--text-soft)] hover:underline">Travel</Link>
        <Link href="/transport" className="inline-flex min-h-10 items-center font-semibold text-[var(--text)] hover:underline">Transport</Link>
        <Link href="/mobility" className="inline-flex min-h-10 items-center text-[var(--text-soft)] hover:underline">Local mobility</Link>
        <Link href="/transfers" className="inline-flex min-h-10 items-center text-[var(--text-soft)] hover:underline">Airport pickups</Link>
      </nav>
      <GroundTravelNav/>
      <header className="grid items-center gap-4 py-3 sm:py-6 lg:grid-cols-[1fr_1.05fr] lg:gap-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gold)]">GTH PRO Transport</p>
          <h1 className={heading.className+" max-w-2xl text-3xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl"}>{title}</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--text-soft)] sm:text-base">{railOnly?"Find train routes and check official railway or verified partner options.":mode==="bus"?"Choose your departure city, arrival city, dates and boarding stops. Continue to your booking provider.":"Find trains, buses, ferries and transfers in one place. Check live availability and book with the selected partner."}</p>
        </div>
        {photo&&<figure className="relative hidden aspect-[16/9] max-h-56 overflow-hidden rounded-2xl border border-[var(--border)] lg:block">
          {/* The local WebP is already optimized and keeps the hero free of inline styles. */}
          <img src={photo.url} alt={photo.alt} fetchPriority="high" className="size-full object-cover object-center"/>
          <figcaption className="absolute bottom-0 left-0 rounded-tr bg-[var(--card)] px-2 py-1 text-xs text-[var(--text)]">Representative transport photograph</figcaption>
        </figure>}
      </header>
      <MediaCredits selections={[photo]}/>
      {(mode==="train"||mode==="bus"||mode==="ferry")?<ConnectedGroundWorkspace mode={mode}/>:<FlagshipTransportConsole initialMode={mode} headingClass={heading.className} enableComparison={enableComparison} railOnly={railOnly}/>}
      {!railOnly&&(mode === "train" || mode === "bus") && <PartnerSpotlight placement={mode} mediaSession={mediaSession}/>}
      {(mode==="train"||mode==="bus")&&<details className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
        <summary className="cursor-pointer font-semibold">Route planning guides</summary>
        <div className="mt-5"><TransportRouteDiscovery mode={mode}/></div>
        {mode==="train"&&<p className="text-sm text-[var(--text-soft)]">For official railway PNR services and train-running enquiries, use the railway authority.</p>}
      </details>}
    </div>
  </main>;
}
