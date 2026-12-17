import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {resolveHomepageDiscoveryPhoto} from "@/components/home/homepageDiscoveryMedia";
import {bannerCampaigns,campaignActive,promotionDestination,safeBannerTarget,promotionEntry,type Placement} from "./spotlight";

export function resolveBanners(placement:Placement,session=createMediaResolverSession(),now=Date.now()){
  return bannerCampaigns(placement).flatMap(campaign=>{
    if(!safeBannerTarget(campaign.id,promotionDestination(campaign.id,placement,new Date(now))) || !campaign.photo || (campaign.endsAt && Date.parse(campaign.endsAt)<=now))return [];
    const [city,country]=campaign.photo;
    const photo=resolveHomepageDiscoveryPhoto(session,"spotlight:"+campaign.id,{city,country,title:campaign.headline,detail:campaign.vertical,href:promotionEntry(campaign.id,placement)});
    if(!photo)return [];
    return [{campaign,href:promotionEntry(campaign.id,placement),photo,active:campaignActive(campaign,now)}];
  });
}
export type ResolvedBanner=ReturnType<typeof resolveBanners>[number];
