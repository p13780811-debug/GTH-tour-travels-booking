/**
 * Runtime only consumes reviewed static manifests. The checked-in legacy
 * asset index records existence and exact Git blob identity, not rights or
 * photo accuracy. Old editorial selections can be preserved explicitly but
 * never promoted to verified supplier photographs.
 */
import transport from "./transport-assets.json";
import {destinationPhotoAtPath} from "./destinationPhotoPool";
import localAssets from "./local-asset-index.json";
import appAssets from "./app-asset-index.json";

export type MediaCategory="travel"|"hotel"|"tour"|"destination"|"stadium"|"property"|"flights"|"train"|"bus"|"ferry"|"cruises"|"cars"|"transfers"|"insurance"|"tender";
export type LicensedPhoto={file:string;category:string;width:number;height:number;sha256:string;bytes:number;source:string;sourcePage:string;author:string;license:string;licenseUrl:string;subject:string;modifications:string;reviewStatus:string;sourceImage?:string;scope?:"app"};
export const localAssetIdentity:Readonly<Record<string,string>>={...localAssets,...appAssets};
const review=(p:LicensedPhoto)=>p.reviewStatus==="approved"&&/^[a-f0-9]{64}$/.test(p.sha256)&&/^[a-z]+-\d{2}\.webp$/.test(p.file)&&p.width===960&&p.height===540&&p.bytes>0&&p.bytes<=350000&&p.author.trim().length>0&&
 (p.source==="Wikimedia Commons"&&(/^(?:CC BY(?:-SA)? (?:2\.0|2\.5|3\.0|4\.0)|CC0 1\.0|Public domain)$/.test(p.license))||p.source==="Pexels"&&p.license==="Pexels License");
export const approvedTransportPhotos:readonly LicensedPhoto[]=(transport.assets as LicensedPhoto[]).filter(review);
export function licensedPhotoPool(category:MediaCategory,scope?:"app"):readonly LicensedPhoto[]{return approvedTransportPhotos.filter(p=>p.category===category&&(!p.scope||p.scope===scope));}
export function knownLocalAsset(path:string):boolean{return !!destinationPhotoAtPath(path)||Object.hasOwn(localAssetIdentity,path)||approvedTransportPhotos.some(p=>path==="/images/transport/"+p.file);}
export function staticAssetIdentity(path:string):string|null{return destinationPhotoAtPath(path)?.sha256??approvedTransportPhotos.find(p=>path==="/images/transport/"+p.file)?.sha256??localAssetIdentity[path]??null;}

export const TRAVEL_EDITORIAL={paris:"/images/cities/paris.jpg",flights:"/images/mega/flights.jpg"} as const;

export const LEGACY_EDITORIAL={travelSocial:"/brand/travel-story.jpg",earthPoster:"/images/global-earth.jpg"} as const;

/** Reviewed area photography comes first. Legacy illustrations remain explicitly labeled. */
export const PROPERTY_HERO_SCENES=[
 {id:"vashi-day",label:"Vashi, Navi Mumbai · Day",src:"/images/locations/navi-mumbai--1.webp",locality:true},
 {id:"thane-day",label:"Yeoor Hills, Thane · Day",src:"/images/locations/thane--1.webp",locality:true},
 {id:"mumbai-night",label:"Marine Drive, Mumbai · Night",src:"/images/locations/mumbai--2.webp",locality:true},
 {id:"architecture",label:"Architecture inspiration (illustration)",src:"/images/real-estate.jpg",locality:false},
 {id:"property-story",label:"Property perspectives (illustration)",src:"/brand/property-story.jpg",locality:false},
 {id:"architecture-study",label:"Architecture study (illustration)",src:"/images/luxury/property.webp",locality:false},
] as const;
