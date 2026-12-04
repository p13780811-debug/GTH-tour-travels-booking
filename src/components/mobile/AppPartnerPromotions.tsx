import MediaCredits from "@/components/media/MediaCredits";
import {APP_HOME_PHOTO} from "@/lib/media/appMedia";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {PARTNER_PROMOTION_DISCLOSURE,PROMOTION_PLACEMENTS,selectPartnerPromotions,type PromotionContext,type PromotionSurface} from "@/lib/mobile/partner-promotions";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import AppPromotionRail, {type PromotionCard} from "./AppPromotionRail";

type PromotionProps={
 surface?:PromotionSurface;
 context?:Pick<PromotionContext,"market"|"transportMode"|"reviewDisruption"|"evergreenOnly">;
 reservedPhotoUrls?:readonly string[];
};

/** Consumer pages mount this view at a shared slot and pass only server-validated trip context. */
export default function AppPartnerPromotions({surface="home",context,reservedPhotoUrls=[]}:PromotionProps={}){
 const market=context?.market&&HOTEL_COUNTRIES.some(country=>country.code===context.market?.country)?context.market:undefined;
 const journeys=selectPartnerPromotions({...context,market,site:"gth-app",surface,placement:PROMOTION_PLACEMENTS[surface]},Date.now());
 if(!journeys.length)return null;
 const session=createMediaResolverSession([APP_HOME_PHOTO,...reservedPhotoUrls]);
 const selected=journeys.flatMap((journey)=>{
  const photo=session.resolveFor(`app-promotion:${journey.id}`,{slug:journey.id,category:journey.assetCategory,scope:"app"});
  if(photo?.kind!=="licensed-editorial"||!photo.credit)return [];
  const card:PromotionCard={id:journey.id,tag:journey.tag,title:journey.title,description:journey.description,cta:journey.cta,href:journey.href,image:{src:photo.url,alt:photo.alt}};
  return [{card,photo,disclosure:journey.disclosure}];
 });
 if(!selected.length)return null;
 return <AppPromotionRail cards={selected.map(({card})=>card)} disclosure={[...new Set([PARTNER_PROMOTION_DISCLOSURE,...selected.map(({disclosure})=>disclosure)])].join(" ")}>
  <MediaCredits selections={selected.map(({photo})=>photo)}/>
 </AppPromotionRail>;
}
