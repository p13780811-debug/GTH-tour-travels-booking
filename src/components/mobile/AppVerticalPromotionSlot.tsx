import AppPartnerPromotions from "@/components/mobile/AppPartnerPromotions";
import type {PromotionMarket,PromotionTransportMode} from "@/lib/mobile/partner-promotions";

type SlotProps={reservedPhotoUrls?:readonly string[]}&(
 |{surface:"hotels"}
 |{surface:"flights"; verifiedArrival?:PromotionMarket; reviewDisruption?:boolean}
 |{surface:"transport"; verifiedMode?:PromotionTransportMode}
);

/** Mount below a vertical's primary action/results. Never infer a place or route from URL text. */
export default function AppVerticalPromotionSlot(props:SlotProps){
 if(props.surface==="hotels")return <AppPartnerPromotions surface="hotels"
  context={{evergreenOnly:true}} reservedPhotoUrls={props.reservedPhotoUrls}/>;
 if(props.surface==="flights"){
  if(!props.verifiedArrival&&!props.reviewDisruption)return null;
  return <AppPartnerPromotions surface="flights" context={{market:props.verifiedArrival,reviewDisruption:props.reviewDisruption}}
   reservedPhotoUrls={props.reservedPhotoUrls}/>;
 }
 if(!props.verifiedMode)return null;
 return <AppPartnerPromotions surface="transport" context={{transportMode:props.verifiedMode}}
  reservedPhotoUrls={props.reservedPhotoUrls}/>;
}
