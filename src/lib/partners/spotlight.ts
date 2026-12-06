import { cardStay, contextualGroundBookingHref, approvedDiscoveryHref } from "@/lib/router/deepLinkFactory";
import { buildPartnerSearch } from "@/lib/travel/partner-search";
import { buildCruiseProviderSearch } from "@/lib/travel/cruise-provider-search";
import { tripDestinationHotelHref } from "@/lib/travel/trip-direct-affiliate";

export const placements = ["home", "hotels", "train", "bus", "transfers", "tours", "activities"] as const;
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
export function promotionDestination(id: CampaignId, placement: Placement, now = new Date()): string | null {
  const sub = "gth_spotlight_" + placement;
  switch (id) {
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
export function promotionEntry(id: CampaignId, placement: Placement): string {
  return "/go/promotions/" + id + "?placement=" + placement;
}
