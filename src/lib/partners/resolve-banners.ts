import {locationPhotoCandidates} from "@/lib/media/locationMedia";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {resolveHomepageDiscoveryPhoto} from "@/components/home/homepageDiscoveryMedia";
import {bannerCampaigns,campaignActive,promotionDestination,safeBannerTarget,promotionEntry,type Placement} from "./spotlight";

export function resolveBanners(placement:Placement,session=createMediaResolverSession(),now=Date.now()){
  return bannerCampaigns(placement).flatMap(campaign=>{
    if(!safeBannerTarget(campaign.id,promotionDestination(campaign.id,placement,new Date(now))) || !campaign.photo || (campaign.endsAt && Date.parse(campaign.endsAt)<=now))return [];
    const [city,country]=campaign.photo;
    const slot="spotlight:"+campaign.id;
    const card={title:campaign.headline,detail:campaign.vertical,href:promotionEntry(campaign.id,placement)};
    // The directory already displays primary city photos. Prefer a different
    // reviewed photo of that city, then a clearly labelled service image.
    if(placement==="destinations"){
      const primary=locationPhotoCandidates({city,country})[0];
      if(primary)session.claimExisting(slot+":directory",[primary.path]);
    }
    const category=campaign.vertical==="Flights"?"flights":campaign.vertical==="Hotels"?"hotel":"transfers";
    const photo=resolveHomepageDiscoveryPhoto(session,slot,{...card,city,country})
      ?? (placement==="destinations"?resolveHomepageDiscoveryPhoto(session,slot+":service",{...card,title:campaign.vertical,category}):null);
    if(!photo)return [];
    return [{campaign,href:promotionEntry(campaign.id,placement),photo,active:campaignActive(campaign,now)}];
  });
}
export type ResolvedBanner=ReturnType<typeof resolveBanners>[number];
