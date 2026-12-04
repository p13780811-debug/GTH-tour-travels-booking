/** Only reviewed, exact-identity, locally stored assets are eligible.
 * No network, geocoding, provider search, guessed slug or country fallback. */
import manifest from "../../../public/images/destinations/attribution.json";

export type DestinationPhoto={
 countryCode:string;slug:string;city:string;file:string;sha256:string;bytes:number;width:number;height:number;
 source:string;sourcePage:string;author:string;license:string;licenseUrl:string;subject:string;
 modifications:string;reviewStatus:"approved";reviewedAt:string;reviewedBy:string;reviewNote:string;
};
const normalize=(value:string)=>value.normalize("NFKC").trim().replace(/\s+/gu," ").toLocaleLowerCase("en");
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digestPattern=/^[a-f0-9]{64}$/;
const countryPattern=/^[A-Z]{2}$/;
const text=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/u.test(v);
function exactHttps(value:unknown,hostname:string,prefix:string){
 if(typeof value!=="string")return false;
 try{const u=new URL(value);return u.protocol==="https:"&&u.hostname===hostname&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.startsWith(prefix);}catch{return false;}
}
function licenseValid(row:DestinationPhoto){
 if(row.source==="Wikimedia Commons"){
  if(!exactHttps(row.sourcePage,"commons.wikimedia.org","/wiki/File:"))return false;
  const m=/^CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0)$/.exec(row.license);
  const expected=m?"https://creativecommons.org/licenses/"+(m[1]?"by-sa":"by")+"/"+m[2]+"/":
   row.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":
   row.license==="Public domain"?"https://creativecommons.org/publicdomain/mark/1.0/":"";
  return !!expected&&row.licenseUrl===expected;
 }
 if(row.source==="Pexels")return exactHttps(row.sourcePage,"www.pexels.com","/photo/")&&row.license==="Pexels License"&&row.licenseUrl==="https://www.pexels.com/license/";
 if(row.source==="Pixabay")return exactHttps(row.sourcePage,"pixabay.com","/photos/")&&row.license==="Pixabay Content License"&&row.licenseUrl==="https://pixabay.com/service/license-summary/";
 return false;
}
export function destinationPhotoPath(row:DestinationPhoto){return "/images/destinations/"+row.file;}
export function validDestinationPhoto(value:unknown):value is DestinationPhoto{
 if(!value||typeof value!=="object")return false;
 const row=value as DestinationPhoto;
 return row.reviewStatus==="approved"&&text(row.reviewedBy,120)&&text(row.reviewNote,500)&&
  typeof row.reviewedAt==="string"&&Number.isFinite(Date.parse(row.reviewedAt))&&
  typeof row.countryCode==="string"&&countryPattern.test(row.countryCode)&&typeof row.slug==="string"&&row.slug.length<=140&&slugPattern.test(row.slug)&&
  text(row.city,140)&&text(row.subject,500)&&text(row.author,500)&&text(row.modifications,500)&&
  typeof row.sha256==="string"&&digestPattern.test(row.sha256)&&
  row.file===row.countryCode.toLowerCase()+"/"+row.slug+"/"+row.sha256+".webp"&&
  row.width===960&&row.height===540&&Number.isInteger(row.bytes)&&row.bytes>0&&row.bytes<=350000&&licenseValid(row);
}
function sourceIdentity(row:DestinationPhoto){
 try{const u=new URL(row.sourcePage);return u.hostname+decodeURIComponent(u.pathname).normalize("NFKC");}catch{return null;}
}
/** Reject duplicate originals/content across all pools, not merely URLs. */
export function buildDestinationPhotoIndex(values:readonly unknown[]){
 const byKey=new Map<string,DestinationPhoto[]>(),byCity=new Map<string,Set<string>>(),byPath=new Map<string,DestinationPhoto>();
 const sources=new Set<string>(),hashes=new Set<string>();
 for(const raw of values){
  if(!validDestinationPhoto(raw))continue;
  const source=sourceIdentity(raw),key=raw.countryCode+"|"+raw.slug+"|"+normalize(raw.city);
  if(!source||sources.has(source)||hashes.has(raw.sha256))continue;
  const pool=byKey.get(key)??[];
  if(pool.length>=10)continue;
  pool.push(raw);byKey.set(key,pool);sources.add(source);hashes.add(raw.sha256);byPath.set(destinationPhotoPath(raw),raw);
  const cityKey=raw.countryCode+"|"+normalize(raw.city),keys=byCity.get(cityKey)??new Set<string>();keys.add(key);byCity.set(cityKey,keys);
 }
 function pool(place:{countryCode:string|null|undefined;slug?:string;city:string}):readonly DestinationPhoto[]{
  if(!place.countryCode||!countryPattern.test(place.countryCode)||!text(place.city,140))return [];
  const city=normalize(place.city);
  if(place.slug!==undefined)return slugPattern.test(place.slug)?byKey.get(place.countryCode+"|"+place.slug+"|"+city)??[]:[];
  // Source-mapped city rows do not carry destination slugs. Permit only one
  // exact country/city identity in the reviewed manifest, never a guessed slug.
  const keys=byCity.get(place.countryCode+"|"+city);
  return keys?.size===1?byKey.get([...keys][0])??[]:[];
 }
 return {pool,byPath};
}
const index=buildDestinationPhotoIndex(Array.isArray(manifest.assets)?manifest.assets:[]);
export const destinationPhotoPool=index.pool;
export function destinationPhotoAtPath(path:string){return index.byPath.get(path);}
export function claimDestinationPhoto(session:{claimExisting:(slot:string,values:readonly string[])=>string|null},slot:string,place:{countryCode:string|null|undefined;slug?:string;city:string}):DestinationPhoto|null{
 const pool=destinationPhotoPool(place);
 const selected=session.claimExisting(slot,pool.map(destinationPhotoPath));
 return selected?destinationPhotoAtPath(selected)??null:null;
}
