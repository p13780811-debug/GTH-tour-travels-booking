import {knownLocalAsset,staticAssetIdentity,licensedPhotoPool,type MediaCategory,type LicensedPhoto} from "./mediaRegistry";

export type VerifiedSupplierPhoto={url:string;provider:"Nuitee"|"Klook"|"GetYourGuide";sourceId:string;verifiedIdentity:true;redistributionAllowed:true;alt:string};
export type MediaSelection={url:string;identity:string;kind:"supplier"|"licensed-editorial"|"existing-editorial";alt:string;credit?:LicensedPhoto;provider?:VerifiedSupplierPhoto["provider"]};
export type MediaRequest={slug:string;category:MediaCategory;suppliers?:readonly VerifiedSupplierPhoto[];preferredLicensed?:readonly LicensedPhoto[];existingEditorial?:readonly string[];alt?:string;scope?:"app"};
const origin="https://www.gthproglobal.com";
const transforms=new Set(["w","h","width","height","quality","q","format","fm","auto","fit","crop","cs","dpr","ixlib"]);
export function imageIdentity(value:string):{url:string;identity:string}|null{
 if(typeof value!=="string"||value.length>2048||/[\u0000-\u0020\\]/u.test(value))return null;
 try{
  const u=new URL(value,origin);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return null;
  if(u.origin===origin&&u.pathname==="/_next/image"){
   const raw=u.searchParams.get("url");return raw&&raw!==value?imageIdentity(raw):null;
  }
  if(u.origin===origin){
   // The already-reviewed property media endpoint is not a static file.
   // Only its exact UUID form is admitted; callers must validate project association.
   if(!u.search&&/^\/api\/property-media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(u.pathname))return {url:u.pathname,identity:"published-property:"+u.pathname.toLowerCase()};
   if(!knownLocalAsset(u.pathname))return null;
   return {url:u.pathname,identity:"asset:"+staticAssetIdentity(u.pathname)};
  }
  if(!u.hostname.includes(".")||u.hostname.endsWith(".local")||u.hostname.endsWith(".internal")||u.hostname.endsWith(".localhost")||/^\d+(?:\.\d+){3}$/.test(u.hostname)||u.hostname.startsWith("["))return null;
  const canonical=new URL(u.href);
  if(["images.pexels.com","images.unsplash.com"].includes(canonical.hostname))for(const k of [...canonical.searchParams.keys()])if(transforms.has(k))canonical.searchParams.delete(k);
  canonical.searchParams.sort();
  return {url:u.href,identity:"remote:"+canonical.href};
 }catch{return null;}
}
function hash(value:string){let n=2166136261;for(const c of value.normalize("NFKC"))n=Math.imul(n^c.codePointAt(0)!,16777619);return n>>>0;}
function rotate<T>(values:readonly T[],key:string):T[]{if(!values.length)return [];const n=hash(key)%values.length;return [...values.slice(n),...values.slice(0,n)];}
function licensed(p:LicensedPhoto):MediaSelection|null{
 const item=imageIdentity("/images/transport/"+p.file);
 return item?{...item,kind:"licensed-editorial",alt:p.subject+" — representative "+(["flights","train","bus","ferry","cruises","cars","transfers"].includes(p.category)?"transport":p.category)+" photograph",credit:p}:null;
}
export function createMediaResolverSession(initial:readonly string[]=[]){
 const usedUrls=new Set<string>(),usedAssets=new Set<string>();
 const claimed=new Map<string,string|null>();
 const resolved=new Map<string,MediaSelection|null>();
 function reserve(value:string):boolean{
  const m=imageIdentity(value);if(!m||usedUrls.has(m.url)||usedAssets.has(m.identity))return false;
  usedUrls.add(m.url);usedAssets.add(m.identity);return true;
 }
 for(const path of initial)reserve(path);
 function resolve(input:MediaRequest):MediaSelection|null{
  const candidates:MediaSelection[]=[];
  for(const supplier of input.suppliers??[]){
   if(supplier.verifiedIdentity!==true||supplier.redistributionAllowed!==true||!supplier.sourceId.trim()||!["Nuitee","Klook","GetYourGuide"].includes(supplier.provider))continue;
   const m=imageIdentity(supplier.url);if(m)candidates.push({...m,kind:"supplier",alt:supplier.alt,provider:supplier.provider});
  }
  const pool=licensedPhotoPool(input.category,input.scope);
  // Match the provided asset to the immutable reviewed registry, not an
  // untrusted caller's claimed license or hash.
  const reviewed=(input.preferredLicensed??[]).map(x=>pool.find(p=>p.sha256===x.sha256&&p.file===x.file)).filter((x):x is LicensedPhoto=>!!x);
  for(const photo of [...reviewed,...rotate(pool,input.slug)]){const m=licensed(photo);if(m)candidates.push(m);}
  // Transitional exact existing editorial selections: no new rights claim
  // and no arbitrary remote image or generic repeated placeholder.
  for(const url of input.existingEditorial??[]){
   if(!url.startsWith("/")||!knownLocalAsset(url))continue;
   const m=imageIdentity(url);if(m)candidates.push({...m,kind:"existing-editorial",alt:input.alt??""});
  }
  for(const m of candidates)if(reserve(m.url))return m;
  return null; // honest text-only card; never reuse or fabricate imagery
 }
 // Stable slots make a server render retry idempotent. Only pass sources already
 // reviewed for the card's subject and rights; never turn a duplicate into a
 // different product/city photograph. A null result is an editorial text card.
 function claimExisting(slot:string,values:readonly (string|null|undefined)[]):string|null{
  if(claimed.has(slot))return claimed.get(slot)!;
  const selected=values.find((value):value is string=>typeof value==="string"&&reserve(value))??null;
  claimed.set(slot,selected);return selected;
 }
 function resolveFor(slot:string,input:MediaRequest):MediaSelection|null{
  if(resolved.has(slot))return resolved.get(slot)!;
  const selected=resolve(input);resolved.set(slot,selected);return selected;
 }
 return {resolve,resolveFor,claimExisting,reserve,usedUrls:()=>new Set(usedUrls),usedAssets:()=>new Set(usedAssets)};
}
export function resolveMediaList(requests:readonly MediaRequest[],reserved:readonly string[]=[]){const session=createMediaResolverSession(reserved);return requests.map(request=>session.resolve(request));}

export type MediaResolverSession=ReturnType<typeof createMediaResolverSession>;
