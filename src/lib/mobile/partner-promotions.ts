import type {MediaCategory} from "@/lib/media/mediaRegistry";

export type PromotionSurface="home"|"flights"|"hotels"|"transport";
export type PromotionPlacement="after-primary"|"after-results"|"after-booking"|"after-route";
export type PromotionTransportMode="cruise"|"airport-transfer"|"car-rental";
export type PromotionMarket={city:string;country:string;verified:true};
export type PromotionContext={
 site:"gth-app";surface:PromotionSurface;placement:PromotionPlacement;
 market?:PromotionMarket;transportMode?:PromotionTransportMode;reviewDisruption?:boolean;evergreenOnly?:boolean;
};
export type PromotionAction="cruise"|"airport-transfer"|"car-rental"|"stays"|"disruption-review";
export type PromotionHref=`/app/services/${"cruises"|"transfers"|"cars"}`|"#hotel-booking-heading"|"/app/hotels"|`/app/hotels?${string}`|"/app/flights#flight-extras";
export type PartnerPromotion={
 id:string;tag:string;title:string;description:string;cta:string;assetCategory:MediaCategory;action:PromotionAction;
 priority:number;placements:readonly `${PromotionSurface}:${PromotionPlacement}`[];
 market?:Omit<PromotionMarket,"verified">;transportMode?:PromotionTransportMode;
 requireMarket?:boolean;requireDisruptionReview?:boolean;
 activeFrom?:string;activeUntil?:string;disclosure:string;
};
export const PROMOTION_PLACEMENTS:Record<PromotionSurface,PromotionPlacement>={home:"after-primary",flights:"after-results",hotels:"after-booking",transport:"after-route"};
export const PARTNER_PROMOTION_DISCLOSURE="GTH PRO may earn a commission on qualifying bookings. Partners set prices, availability and terms. Photographs are representative.";
export const PARTNER_PROMOTION_REGISTRY:readonly PartnerPromotion[]=[
 {id:"trip-by-sea",tag:"Cruises",title:"Find a cruise to suit your trip",description:"Explore ocean sailings and harbour experiences.",cta:"Explore cruises",action:"cruise",assetCategory:"cruises",priority:30,placements:["home:after-primary","transport:after-route"],transportMode:"cruise",disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"home-pickup",tag:"Airport transfers",title:"Plan your airport pickup",description:"Review transfer options and pickup requirements before you travel.",cta:"Explore airport transfers",action:"airport-transfer",assetCategory:"transfers",priority:20,placements:["home:after-primary","transport:after-route"],transportMode:"airport-transfer",disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"self-drive",tag:"Car rentals",title:"Explore at your own pace",description:"Compare car rental options and check the provider’s terms.",cta:"Explore car rentals",action:"car-rental",assetCategory:"cars",priority:10,placements:["home:after-primary","transport:after-route"],transportMode:"car-rental",disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"arrival-pickup",tag:"Airport transfers",title:"Plan your airport pickup",description:"Review pickup options and confirm your destination and terminal with the provider.",cta:"Explore airport transfers",action:"airport-transfer",assetCategory:"transfers",priority:30,placements:["flights:after-results"],requireMarket:true,disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"arrival-stays",tag:"Hotels",title:"Find your kind of stay",description:"Check room options and final terms with the booking provider.",cta:"Explore hotel options",action:"stays",assetCategory:"hotel",priority:20,placements:["flights:after-results"],requireMarket:true,disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"app-stays",tag:"Hotels",title:"Find your kind of stay",description:"Check room options and final terms with the booking provider.",cta:"Back to hotel search",action:"stays",assetCategory:"hotel",priority:30,placements:["hotels:after-booking"],disclosure:PARTNER_PROMOTION_DISCLOSURE},
 {id:"flight-disruption",tag:"Flight protection",title:"Need help after a flight disruption?",description:"Compare independent help and check provider requirements. Eligibility and any fees depend on your circumstances.",cta:"Review flight protection",action:"disruption-review",assetCategory:"flights",priority:10,placements:["flights:after-results"],requireDisruptionReview:true,disclosure:PARTNER_PROMOTION_DISCLOSURE},
];
const normalizedCity=(city:string)=>city.normalize("NFKC").trim().replace(/\s+/g," ");
const validCountry=(country:string)=>/^[A-Z]{2}$/.test(country)&&country!=="XX"&&country!=="ZZ";
function validMarket(input?:PromotionMarket):PromotionMarket|undefined{
 if(input?.verified!==true||typeof input.city!=="string"||typeof input.country!=="string"||!validCountry(input.country))return;
 const city=normalizedCity(input.city);
 if(!/^[\p{L}\p{M} .'-]{2,80}$/u.test(city))return;
 return {city,country:input.country,verified:true};
}
const isoInstant=(value:string)=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)&&(dateNumber(value));
function dateNumber(value:string){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime()))return NaN;
 const canonical=value.includes(".")?value:value.replace("Z",".000Z");
 return date.toISOString()===canonical?date.getTime():NaN;
}
function active(candidate:PartnerPromotion,now:number){
 const start=candidate.activeFrom===undefined?-Infinity:isoInstant(candidate.activeFrom);
 const end=candidate.activeUntil===undefined?Infinity:isoInstant(candidate.activeUntil);
 return typeof start==="number"&&typeof end==="number"&&now>=start&&now<end;
}
function approvedHref(action:PromotionAction, surface:PromotionSurface, market?:PromotionMarket):PromotionHref|null{
 switch(action){
  case "cruise":return "/app/services/cruises";
  case "airport-transfer":return "/app/services/transfers";
  case "car-rental":return "/app/services/cars";
  case "stays":return surface==="hotels"?"#hotel-booking-heading":market?`/app/hotels?${new URLSearchParams({view:"booking",city:market.city,country:market.country})}`:"/app/hotels";
  case "disruption-review":return "/app/flights#flight-extras";
  default:return null;
 }
}
export type SelectedPromotion=PartnerPromotion&{href:PromotionHref};

/** Deterministic, side-effect free. If a match cannot be verified, do not substitute a different city or route. */
export function selectPartnerPromotions(ctx:PromotionContext,now:number,registry:readonly PartnerPromotion[]=PARTNER_PROMOTION_REGISTRY):SelectedPromotion[]{
 if(ctx.site!=="gth-app"||!Object.hasOwn(PROMOTION_PLACEMENTS,ctx.surface)||PROMOTION_PLACEMENTS[ctx.surface]!==ctx.placement||!Number.isFinite(now))return [];
 const place=validMarket(ctx.market),slot=`${ctx.surface}:${ctx.placement}` as const;
 const eligible=registry.filter(item=>{
  if(!item.placements.includes(slot)||!active(item,now)||!item.disclosure.trim()||!Number.isFinite(item.priority))return false;
  if(ctx.evergreenOnly&&(item.activeFrom!==undefined||item.activeUntil!==undefined))return false;
  if(item.requireMarket&&!place)return false;
  if(item.market&&(!place||item.market.country!==place.country||normalizedCity(item.market.city).toLocaleLowerCase("en")!==place.city.toLocaleLowerCase("en")))return false;
  if(ctx.surface==="transport"&&(!ctx.transportMode||item.transportMode!==ctx.transportMode))return false;
  if(item.requireDisruptionReview&&ctx.reviewDisruption!==true)return false;
  return true;
 }).sort((a,b)=>b.priority-a.priority||Number(Boolean(b.market))-Number(Boolean(a.market))||a.id.localeCompare(b.id));
 const ids=new Set<string>(),links=new Set<PromotionHref>();
 return eligible.flatMap(item=>{
  const href=approvedHref(item.action,ctx.surface,place);
  if(!href||ids.has(item.id)||links.has(href))return [];
  ids.add(item.id);links.add(href);
  return [{...item,href,title:item.action==="stays"&&place?`Find a stay in ${place.city}`:item.title}];
 }).slice(0,6);
}
