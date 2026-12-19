import type {TransportBookingService} from "./transport-marketplace-context";

/** Existing editorial artwork. Not live supplier imagery or inventory. */
export const journeyCityPhoto=(slug:string)=>"/images/cities/"+slug+".jpg";

export type JourneyGalleryMode = "train" | "bus" | "ferry" | "cars" | "transfers";
export type JourneyGalleryStop = [photo:string, label:string, to:string, from?:string, service?:TransportBookingService];
export const journeyGalleryCollections:Record<JourneyGalleryMode,[string,...JourneyGalleryStop[]]> = {
  train:["By rail",
    ["tokyo","Tokyo → Kyoto","Kyoto, JP","Tokyo, JP"],
    ["pune","Mumbai → Pune","Pune, IN","Mumbai, IN"],
    ["edinburgh","London → Edinburgh","Edinburgh, GB","London, GB"],
    ["seoul","Seoul → Busan","Busan, KR","Seoul, KR"],
    ["jaipur","Delhi → Jaipur","Jaipur, IN","Delhi, IN"],
    ["agra","Delhi → Agra","Agra, IN","Delhi, IN"]],
  bus:["City to city",
    ["bangkok","Bangkok → Chiang Mai","Chiang Mai, TH","Bangkok, TH"],
    ["mysore","Bengaluru → Mysuru","Mysuru, IN","Bengaluru, IN"],
    ["jaipur","Delhi → Jaipur","Jaipur, IN","Delhi, IN"],
    ["kuala-lumpur","Singapore → Kuala Lumpur","Kuala Lumpur, MY","Singapore, SG"],
    ["pune","Mumbai → Pune","Pune, IN","Mumbai, IN"],
    ["chennai","Chennai → Puducherry","Puducherry, IN","Chennai, IN"]],
  ferry:["Island crossings",
    ["phuket","Phuket → Koh Phi Phi","Koh Phi Phi, TH","Phuket, TH"],
    ["andaman","Andaman Islands","Andaman, IN"],
    ["athens","Athens & the Greek islands","Athens, GR"],
    ["hong-kong","Hong Kong harbour","Hong Kong, HK"],
    ["bali","Bali island connections","Bali, ID"],
    ["kochi","Kochi waterfront","Kochi, IN"]],
  cars:["Pick your drive",
    ["dubai","Dubai · Airport pickup","Dubai DXB, AE"],
    ["barcelona","Barcelona · City rentals","Barcelona, ES"],
    ["goa","Goa · Compare flexible terms","Goa, IN"],
    ["bali","Bali · Coastal drives","Bali, ID",undefined,"localrent"],
    ["rome","Rome · Family cars","Rome, IT"],
    ["amsterdam","Amsterdam · One-way options","Amsterdam, NL"]],
  transfers:["Airport pickups",
    ["rome","Rome · FCO","Rome FCO, IT",undefined,"kiwitaxi"],
    ["amsterdam","Amsterdam · AMS","Amsterdam AMS, NL",undefined,"intui"],
    ["barcelona","Barcelona · BCN","Barcelona BCN, ES",undefined,"quick-transfer"],
    ["lisbon","Lisbon · LIS","Lisbon LIS, PT"],
    ["zurich","Zurich · ZRH","Zurich ZRH, CH"],
    ["tokyo","Tokyo · HND","Tokyo HND, JP"]]
};
export function journeyGalleryPhotoPaths(mode:JourneyGalleryMode):string[]{
  const [, ...stops]=journeyGalleryCollections[mode];
  return stops.map(([slug])=>journeyCityPhoto(slug));
}
