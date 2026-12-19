import {imageIdentity,type MediaResolverSession,type MediaSelection} from "@/lib/media/mediaFactory";
import {resolveLocationPhoto} from "@/lib/media/locationMedia";
import {licensedPhotoPool,type MediaCategory} from "@/lib/media/mediaRegistry";
import {claimDestinationPhoto,destinationPhotoPath} from "@/lib/media/destinationPhotoPool";

export type HomepageDiscoveryCard={title:string;detail:string;href:string;city?:string;country?:string;venue?:string;category?:string;file?:string;editorial?:string;exactEditorial?:string};

/** Explicit, existing homepage editorial selections never fall back to an unrelated photograph. */
export function resolveHomepageDiscoveryPhoto(media:MediaResolverSession,slot:string,card:HomepageDiscoveryCard,includeDiscoveryAlternates=false):MediaSelection|null {
  if(card.exactEditorial){
    const path=media.claimExisting(slot,[card.exactEditorial]);
    const photo=path?imageIdentity(path):null;
    return photo?{...photo,kind:"existing-editorial",alt:card.title+" destination photograph"}:null;
  }
  const category=(card.category??"travel") as MediaCategory;
  let photo=card.city&&card.country
    ?resolveLocationPhoto(media,slot,{city:card.city,country:card.country,venue:card.venue},includeDiscoveryAlternates)
    :media.resolveFor(slot,{slug:slot,category,scope:"app",preferredLicensed:card.file?licensedPhotoPool(category,"app").filter(p=>p.file===card.file):[],existingEditorial:card.editorial?[card.editorial]:[],alt:card.title+" category imagery"});
  if(!photo&&card.city&&card.country&&!card.venue){
    const alternate=claimDestinationPhoto(media,slot+":alternate",{city:card.city,countryCode:card.country});
    if(alternate)photo={url:destinationPhotoPath(alternate),identity:alternate.sha256,kind:"licensed-editorial",alt:alternate.subject,credit:{...alternate,category:"destination"}};
  }
  return photo;
}
