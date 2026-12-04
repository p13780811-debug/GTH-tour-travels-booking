import MediaCredits from "@/components/media/MediaCredits";
import {APP_HOME_PHOTO} from "@/lib/media/appMedia";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import AppPromotionRail, {type PromotionCard} from "./AppPromotionRail";

const journeys=[
 {id:"trip-by-sea",title:"Find a cruise to suit your trip",description:"Explore ocean sailings and harbour experiences.",cta:"Explore cruises",href:"/app/services/cruises",category:"cruises"},
 {id:"airport-pickup",title:"Plan your airport pickup",description:"Review transfer options and pickup requirements before you travel.",cta:"Explore airport transfers",href:"/app/services/transfers",category:"transfers"},
 {id:"self-drive",title:"Explore at your own pace",description:"Compare car rental options and check the provider’s terms.",cta:"Explore car rentals",href:"/app/services/cars",category:"cars"},
] as const;

/** Curated evergreen partner journeys, not a campaign feed or a claim about inventory. */
export default function AppPartnerPromotions(){
 const session=createMediaResolverSession([APP_HOME_PHOTO]);
 const selected=journeys.flatMap((journey)=>{
  const photo=session.resolveFor(`app-promotion:${journey.id}`,{slug:journey.id,category:journey.category,scope:"app"});
  if(photo?.kind!=="licensed-editorial"||!photo.credit)return [];
  const card:PromotionCard={id:journey.id,title:journey.title,description:journey.description,cta:journey.cta,href:journey.href,image:{src:photo.url,alt:photo.alt}};
  return [{card,photo}];
 });
 if(!selected.length)return null;
 return <AppPromotionRail cards={selected.map(({card})=>card)}>
  <MediaCredits selections={selected.map(({photo})=>photo)}/>
 </AppPromotionRail>;
}
