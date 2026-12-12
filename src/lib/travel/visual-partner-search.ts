import {trackKlookDestination} from "@/lib/travel/partner-search";
import {GETYOURGUIDE_PARTNER_ID} from "@/lib/travel/cruise-provider-search";

/** Only fixed supplier search endpoints can receive a visual-card click. */
export function visualPartnerSearch(provider:string|null, city:string, country:string, title:string|null):string|null {
 const query=[title,city,country].filter(Boolean).join(" ");
 if(provider==="klook"){
  const destination=new URL("https://www.klook.com/en-IN/search/result/");
  destination.searchParams.set("query",query);
  return trackKlookDestination(destination,"gth_visual_sights");
 }
 if(provider!=="guide")return null;
 const destination=new URL("https://www.getyourguide.com/s/");
 destination.search=new URLSearchParams({
  q:query,partner_id:GETYOURGUIDE_PARTNER_ID,utm_medium:"online_publisher",cmp:"gth_visual_sights"
 }).toString();
 return destination.href;
}
