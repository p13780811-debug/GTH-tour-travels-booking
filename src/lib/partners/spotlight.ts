import { cardStay, contextualGroundBookingHref, approvedDiscoveryHref } from "@/lib/router/deepLinkFactory";
import { buildPartnerSearch } from "@/lib/travel/partner-search";
import { buildCruiseProviderSearch } from "@/lib/travel/cruise-provider-search";
import { tripDestinationHotelHref, tripDirectHref } from "@/lib/travel/trip-direct-affiliate";

export const placements = ["home", "hotels", "train", "bus", "transfers", "tours", "activities", "flights", "transport", "travel", "cars", "ferry", "destinations", "featured"] as const;
export type Placement = (typeof placements)[number];
export type CampaignId = "nuitee" | "12go" | "klook" | "getyourguide" | "trip" | "impact" | "travelpayouts";
type Schedule = { startsAt: string; endsAt: string | null };
export type Campaign = Schedule & {
  id: CampaignId; brand: string; vertical: string; headline: string; cta: string;
  badge: "Official partner" | "Booking partner" | "Affiliate network" | "Attribution network";
  /** Exact city and country from the reviewed local photography registry. */
  photo?: readonly [string, string];
  priority: number; mobileRatio: "5/4"; desktopRatio: "3/2";
};
const evergreen = { startsAt: "2026-12-05T00:00:00Z", endsAt: null, mobileRatio: "5/4", desktopRatio: "3/2" } as const;
export const campaigns: readonly Campaign[] = [
  {...evergreen, id:"nuitee", brand:"Nuitée", vertical:"Hotels", headline:"Stay in London", cta:"Search London hotels", badge:"Booking partner", photo:["London","GB"], priority:10},
  {...evergreen, id:"12go", brand:"12Go", vertical:"Ground transport", headline:"Mumbai to Pune", cta:"See departures", badge:"Official partner", photo:["Mumbai","IN"], priority:20},
  {...evergreen, id:"klook", brand:"Klook", vertical:"Activities", headline:"Explore Paris", cta:"Find activities", badge:"Booking partner", photo:["Paris","FR"], priority:30},
  {...evergreen, id:"getyourguide", brand:"GetYourGuide", vertical:"Experiences", headline:"Cruise Dubai’s waterfront", cta:"Find sightseeing cruises", badge:"Booking partner", photo:["Dubai","AE"], priority:40},
  {...evergreen, id:"trip", brand:"Trip.com", vertical:"Hotels", headline:"Discover stays in Tokyo", cta:"Explore Tokyo hotels", badge:"Booking partner", photo:["Tokyo","JP"], priority:50},
  {...evergreen, id:"travelpayouts", brand:"Travelpayouts", vertical:"Travel essentials", headline:"Leave your bags for the day", cta:"Find luggage storage", badge:"Affiliate network", priority:60},
  {...evergreen, id:"impact", brand:"impact.com", vertical:"Publisher information", headline:"How partner referrals work", cta:"Read our disclosure", badge:"Attribution network", priority:70},
];
const first: Record<Placement, readonly CampaignId[]> = {
  flights:[], transport:["12go"], travel:["nuitee"], cars:["12go"], ferry:["12go"], destinations:["nuitee"], featured:["nuitee"],
  home:[], hotels:["nuitee","trip"], train:["12go"], bus:["12go"], transfers:["12go"],
  tours:["klook","getyourguide"], activities:["klook","getyourguide"],
};
export function orderedCampaigns(placement: Placement): Campaign[] {
  const order = first[placement];
  const rank = (c: Campaign) => order.includes(c.id) ? order.indexOf(c.id) : order.length + c.priority;
  return [...campaigns].sort((a,b) => rank(a)-rank(b));
}
// Display only customer-facing booking providers; attribution networks stay internal.
export function customerCampaigns(placement: Placement): Campaign[] {
  return orderedCampaigns(placement).filter(c => c.badge === "Booking partner" || c.badge === "Official partner");
}
export function campaignActive(c: Schedule, now: number): boolean {
  return Date.parse(c.startsAt) <= now && (c.endsAt === null || now < Date.parse(c.endsAt));
}
export function isPlacement(s: string): s is Placement {
  return placements.some(p => p === s);
}
/** Public, reviewed publisher identifiers belong to the existing supplier builders. */
export function promotionDestination(id: BannerId, placement: Placement, now = new Date()): string | null {
  const sub = "gth_spotlight_" + placement;
  switch (id) {
    case "aviasales":
      return "/go/marketplace?"+new URLSearchParams({mode:"flights",from:"BOM",to:"CCU",start:cardStay(now).checkin,people:"1"});
    case "bookaway":
      return "/go/transport/bookaway?"+new URLSearchParams({mode:"bus",from:"Bangkok",to:"Chiang Mai",date:cardStay(now).checkin,people:"2"});
    case "pickup": {
      const href=buildPartnerSearch({kind:"transfers",destination:"Singapore"});
      if(!href)return null;
      const url=new URL(href);
      url.searchParams.set("sub_id",sub);
      return url.href;
    }
    case "trip-flight": {
      const href=tripDirectHref("flights");
      if(!href)return null;
      const url=new URL(href);
      url.searchParams.set("trip_sub1",sub);
      return url.href;
    }
    case "nuitee": return "/api/hotels/booking?city=London&country=GB&currency=GBP";
    case "12go": {
      const mode = placement === "transfers" ? "transfer" : placement === "bus" ? "bus" : "train";
      return contextualGroundBookingHref({mode,from:"Mumbai",to:"Pune",date:cardStay(now).checkin,people:2},now);
    }
    case "trip": {
      const href = tripDestinationHotelHref("tokyo","JP");
      if (!href) return null;
      const u = new URL(href); u.searchParams.set("trip_sub1",sub); return u.href;
    }
    case "klook": {
      const href = buildPartnerSearch({kind:"activities",destination:"Paris"});
      if (!href) return null;
      const u = new URL(href); u.searchParams.set("sub_id",sub); return u.href;
    }
    case "getyourguide": {
      const href = buildCruiseProviderSearch("Dubai","gyg","sightseeing");
      if (!href) return null;
      const u = new URL(href); u.searchParams.set("cmp",sub); return u.href;
    }
    case "travelpayouts": return approvedDiscoveryHref("https://radicalstorage.tpo.lv/iDuI1UD0");
    case "impact": return "/affiliate-disclosure#partner-networks";
  }
}
export function promotionEntry(id: BannerId, placement: Placement): string {
  return "/go/promotions/" + id + "?placement=" + placement;
}

// One schedule for storefront banners. Partner marks stay in the separate
// directory, so a second product never creates a duplicate partner logo.
export type BannerId=CampaignId|"trip-flight"|"aviasales"|"pickup"|"bookaway";
export type Banner=Omit<Campaign,"id">&{id:BannerId};
const extra:Banner[]=[
  {...evergreen,id:"trip-flight",brand:"Trip.com",vertical:"Flights",headline:"Plan your next flight",cta:"Explore flight offers",badge:"Booking partner",photo:["New York","US"],priority:15},
  {...evergreen,id:"aviasales",brand:"Aviasales",vertical:"Flights",headline:"Mumbai to Kolkata",cta:"Compare fares",badge:"Booking partner",photo:["Kolkata","IN"],priority:16},
  {...evergreen,id:"pickup",brand:"Klook",vertical:"Airport transfers",headline:"Arrive in Singapore",cta:"Find airport pickup",badge:"Booking partner",photo:["Singapore","SG"],priority:17},
  {...evergreen,id:"bookaway",brand:"Bookaway",vertical:"Intercity bus",headline:"Bangkok to Chiang Mai",cta:"Explore buses",badge:"Booking partner",photo:["Bangkok","TH"],priority:18},
];
const explore=["nuitee","aviasales","klook","trip","trip-flight","getyourguide"] as const;
const arrival=["nuitee","aviasales","pickup","trip","trip-flight"] as const;
const targets:Record<Placement,readonly BannerId[]>={
  home:[], featured:[...explore,"pickup","12go","bookaway"], travel:[...explore,"12go","bookaway","pickup"],
  flights:["aviasales","nuitee","pickup","trip-flight","trip"], hotels:explore,
  train:explore,bus:explore,transport:explore,cars:explore,transfers:explore,ferry:explore,
  tours:arrival,activities:arrival,destinations:arrival,
};
export function bannerCampaigns(placement:Placement):Banner[]{
  if(!isPlacement(placement))return [];
  const pool:Banner[]=[...customerCampaigns(placement),...extra];
  return targets[placement].flatMap(id=>pool.filter(c=>c.id===id));
}

// Never take a redirect or photo URL from the request.
export function safeBannerTarget(id:BannerId,href:string|null){
  if(!href || /[\\\s#\x00-\x1f]/.test(href))return false;
  const local:Partial<Record<BannerId,string>>={
    nuitee:"/api/hotels/booking",aviasales:"/go/marketplace","12go":"/go/transport/reserve",bookaway:"/go/transport/bookaway"
  };
  if(Object.hasOwn(local,id))return href.startsWith(local[id]+"?");
  try{
    const url=new URL(href);
    if(url.username||url.password||url.protocol!=="https:"||url.port)return false;
    if(id==="pickup"||id==="klook"){
      const target=new URL(url.searchParams.get("u")??"");
      return url.hostname==="tp.media"&&url.pathname==="/r"&&target.protocol==="https:"&&!target.port&&target.hostname==="www.klook.com"
        && !target.username&&!target.password&&target.pathname==="/en-IN/search/result/";
    }
    if(id==="getyourguide")return url.hostname==="www.getyourguide.com"&&url.pathname==="/s/";
    return url.hostname==="www.trip.com"&&((id==="trip-flight"&&url.pathname==="/flights/")||
      (id==="trip"&&url.pathname==="/hotels/tokyo-hotels-list-228/"));
  }catch{return false}
}
