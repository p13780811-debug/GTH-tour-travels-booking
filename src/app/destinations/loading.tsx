import TravelSectionNav from "@/components/travel/TravelSectionNav";
import FeaturedDestinations from "./FeaturedDestinations";

/** Stream immediately from the checked-in photo catalog, with no data fetch. */
export default function Loading(){
 return <>
  <p role="status" aria-live="polite" className="mx-auto max-w-7xl px-4 py-2 text-xs text-[var(--text-soft)] sm:px-6">Loading destination view…</p>
  <div aria-busy="true">
   <FeaturedDestinations navigation={<TravelSectionNav/>}/>
  </div>
 </>;
}
