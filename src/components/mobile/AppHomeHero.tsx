import Image from "next/image";
import {APP_HOME_MEDIA} from "@/lib/media/appMedia";
import AppText from "./AppText";
import {AppWelcomeLine} from "./AppContinuation";
import EcosystemUnifiedSearch from "@/app/mega-aggregator/EcosystemUnifiedSearch";

/** Existing bundled editorial photography, served directly as a static asset. */
export default function AppHomeHero(){
 return <header className="gth-app-home-hero mx-auto w-full max-w-6xl px-4 pt-2">
  <div data-app-editorial-hero className="relative h-40 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] sm:h-52">
   <Image src={APP_HOME_MEDIA.url} alt={APP_HOME_MEDIA.alt} fill unoptimized priority sizes="(max-width:640px) 100vw,1152px" className="object-cover"/>
   <div className="absolute left-3 top-3 w-fit max-w-[calc(100%_-_1.5rem)] rounded-xl border border-[var(--border)] bg-[var(--bg)]/95 px-3 py-2 text-[var(--text)] backdrop-blur-sm">
    <AppWelcomeLine/>
    <h1 aria-label="GTH PRO Home" className="break-words font-heading text-[clamp(1.5rem,6.7vw,2.125rem)]! font-semibold! leading-tight! tracking-tight!"><AppText id="heroTitle"/></h1>
    <p className="mt-1 text-sm leading-snug text-[var(--text-soft)]"><AppText id="heroSubtitle"/></p>
   </div>
  </div>
  <div data-app-search-dock className="relative z-10 -mt-5"><EcosystemUnifiedSearch appHome/></div>
 </header>;
}
