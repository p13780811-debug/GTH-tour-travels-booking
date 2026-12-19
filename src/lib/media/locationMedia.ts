import manifest from "./location-assets.json";
import {imageIdentity,type MediaResolverSession,type MediaSelection} from "./mediaFactory";
import {knownLocalAsset,staticAssetIdentity,type LicensedPhoto} from "./mediaRegistry";

/** Exact-location metadata extends the existing reviewed static media registry.
 * A search result or a filename alone never establishes location or rights. */
export type LocationPhoto=LicensedPhoto&{
 entity:{kind:"city"|"venue";slug:string;city:string;country:string};
 path:string;gitBlob:string;sourceEntity:string;reviewedAt:string;discoveryAlternate?:true;
};
export type LocationSubject={city:string;country:string;venue?:string};
const key=(value:string)=>value.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");
function reviewed(p:LocationPhoto):boolean{
 if(p.reviewStatus!=="approved"||!p.entity||!/^([A-Z]{2})$/.test(p.entity.country)||!p.entity.city?.trim()||!["city","venue"].includes(p.entity.kind)||!/^\d{4}-\d{2}-\d{2}$/.test(p.reviewedAt)||!/^https:\/\/en\.wikipedia\.org\/wiki\//.test(p.sourceEntity))return false;
 if(!/^\/images\/locations\/[a-z0-9]+(?:-[a-z0-9]+)*--[1-9]\.webp$/.test(p.path)||!knownLocalAsset(p.path)||staticAssetIdentity(p.path)!==p.gitBlob||!/^[a-f0-9]{64}$/.test(p.sha256)||p.width!==960||p.height!==540||p.bytes<1||p.bytes>350000||!p.author?.trim())return false;
 try{
  const page=new URL(p.sourcePage),license=new URL(p.licenseUrl);
  if(page.protocol!=="https:"||page.username||page.password||page.port||page.hash||license.protocol!=="https:")return false;
  if(p.source==="Wikimedia Commons"){
   const cc=/^CC (BY(?:-SA)?) (2\.0|2\.5|3\.0|4\.0)$/.exec(p.license);
   const expected=cc?"https://creativecommons.org/licenses/"+cc[1].toLowerCase()+"/"+cc[2]+"/":p.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":p.license==="Public domain"?"https://creativecommons.org/publicdomain/mark/1.0/":"";
   return p.licenseUrl===expected&&page.hostname==="commons.wikimedia.org"&&page.pathname.startsWith("/wiki/File:")&&license.hostname==="creativecommons.org"&&/^(?:CC BY(?:-SA)? (?:2\.0|2\.5|3\.0|4\.0)|CC0 1\.0|Public domain)$/.test(p.license);
  }
  return p.source==="Pexels"&&page.hostname==="www.pexels.com"&&page.pathname.startsWith("/photo/")&&p.license==="Pexels License"&&p.licenseUrl==="https://www.pexels.com/license/";
 }catch{return false;}
}
export const approvedLocationPhotos:readonly LocationPhoto[]=(manifest.assets as LocationPhoto[]).filter(reviewed);

/** Property editorial scenes are opt-in; they do not alter travel or venue discovery. */
export const approvedPropertyHeroPhotos=approvedLocationPhotos.filter(photo=>photo.category==="property");

export function locationPhotoCandidates(subject:LocationSubject,includeDiscoveryAlternates=false):readonly LocationPhoto[]{
 if(!subject.city||!subject.country)return [];
 return approvedLocationPhotos.filter(p=>p.category!=="property"&&(includeDiscoveryAlternates||!p.discoveryAlternate)&&p.entity.country===subject.country&&key(p.entity.city)===key(subject.city)&&
  (subject.venue?p.entity.kind==="venue"&&p.entity.slug===subject.venue:p.entity.kind==="city"));
}
/** The established session reserves URLs and underlying asset identity per view.
 * No alternate city's photograph, generic stock or AI image is a fallback. */
export function resolveLocationPhoto(session:MediaResolverSession,slot:string,subject:LocationSubject,includeDiscoveryAlternates=false):MediaSelection|null{
 // Primary --1 first; reviewed alternates are independent of manifest order.
 const candidates=[...locationPhotoCandidates(subject,includeDiscoveryAlternates)].sort((a,b)=>a.path.localeCompare(b.path));
 if(!candidates.length)return null;
 const path=session.claimExisting(slot,candidates.map(p=>p.path));
 const photo=candidates.find(p=>p.path===path),identity=path?imageIdentity(path):null;
 return photo&&identity?{...identity,kind:"licensed-editorial",alt:photo.subject,credit:photo}:null;
}
