import {destinationCountrySuffix,validatedCountry} from "../../../lib/destinations/country";

export type DestinationRow={id:string;slug:string;name:string;description:string|null;country:string|null;country_code:string|null;is_active:boolean;media_rights_verified:boolean|null;source_name:string|null;source_url:string|null;seo_title:string|null;seo_description:string|null};
export type DestinationLookup={status:"found";row:DestinationRow;snapshotAt?:number}|{status:"missing"|"ambiguous"};
type Store=Pick<Cache,"match"|"put"|"delete">;
const FRESH=600_000, RETAIN=3_600_000, MAX=32_768;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const uuidPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export class TransientDestinationRead extends Error {
 constructor(){super("Temporary public destination source failure");this.name="TransientDestinationRead";}
}
export function temporaryDestinationResponse(status:number,error:unknown):boolean{
 if([502,503,504].includes(status))return true;
 if(!error||typeof error!=="object")return false;
 if(status===500&&"code" in error&&error.code==="57014")return true;
 return status===0&&"message" in error&&typeof error.message==="string"&&/^(?:TypeError:\s*)?(?:fetch failed|Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed)$/i.test(error.message);
}
export function detailSnapshotStore():Store|undefined{
 if(process.env.GTH_CLOUDFLARE_INGRESS!=="1"||process.env.VERCEL_ENV!=="production"||process.env.GTH_PUBLIC_LAUNCH_ENABLED!=="true")return undefined;
 return (globalThis as typeof globalThis&{caches?:CacheStorage&{default?:Store}}).caches?.default;
}
export function detailSnapshotKey(slug:string,country:string):Request|null{
 if(slug.length>140||!slugPattern.test(slug)||country!==""&&validatedCountry(country)!==country)return null;
 const url=new URL("https://www.gthproglobal.com/__gth_public_destination_identity_v1/"+slug);
 url.searchParams.set("country",country);
 return new Request(url);
}
export function projectDestinationSnapshotRow(value:unknown,slug:string,country:string):DestinationRow|null{
 if(!value||typeof value!=="object")return null;
 const r=value as Record<string,unknown>, text=(x:unknown,max:number):x is string|null=>x===null||typeof x==="string"&&x.length<=max;
 if(typeof r.id!=="string"||!uuidPattern.test(r.id)||r.is_active!==true||
  typeof r.slug!=="string"||r.slug.length>140||!slugPattern.test(r.slug)||
  typeof r.name!=="string"||!r.name.trim()||r.name.length>120||
  !text(r.country,80)||r.country!==null&&validatedCountry(r.country)!==r.country||
  !(r.country_code===null||typeof r.country_code==="string"&&/^[A-Z]{2}$/.test(r.country_code))||
  !(r.media_rights_verified===null||typeof r.media_rights_verified==="boolean")||
  !text(r.description,16000)||!text(r.source_name,300)||!text(r.source_url,2000)||!text(r.seo_title,300)||!text(r.seo_description,1000))return null;
 if(country&&r.country!==country)return null;
 if(r.slug!==slug){
  const suffix=country?destinationCountrySuffix(slug,country):null;
  if(!suffix||r.slug!==suffix.slug||r.country_code!==suffix.code)return null;
 }
 return {id:r.id,slug:r.slug,name:r.name,description:r.description,country:r.country,country_code:r.country_code as string|null,is_active:true,media_rights_verified:r.media_rights_verified,source_name:r.source_name,source_url:r.source_url,seo_title:r.seo_title,seo_description:r.seo_description};
}
async function previous(store:Store,key:Request,slug:string,country:string,now:number){
 try{
  const response=await store.match(key);
  if(!response||response.status!==200||response.headers.has("set-cookie")||response.headers.get("content-type")!=="application/json"||!response.body)return null;
  const at=Number(response.headers.get("x-gth-snapshot-at")),len=Number(response.headers.get("content-length"));
  if(!Number.isSafeInteger(at)||at<=0||now<at||now-at>=RETAIN||!Number.isSafeInteger(len)||len<1||len>MAX)return null;
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,body="",expired=false,complete=false;
  const cancel=()=>{void reader.cancel().catch(()=>{});};
  const timer=setTimeout(()=>{expired=true;cancel();},1000);
  try{
   for(;;){const {value,done}=await reader.read();if(expired)return null;if(done){complete=true;break;}
    size+=value.byteLength;if(size>MAX)return null;body+=decoder.decode(value,{stream:true});}
   if(size!==len)return null;
   const row=projectDestinationSnapshotRow(JSON.parse(body+decoder.decode()),slug,country);
   return row?{row,at}:null;
  }finally{clearTimeout(timer);if(!complete)cancel();reader.releaseLock();}
 }catch{return null;}
}
/** Positive public identities only. No private data, arbitrary queries, prices,
 * HTML, or negative results. Never use stale on confirmed removal/ambiguity,
 * authorization/configuration failure or quota. Cache is regional and bounded. */
export async function readDestinationSnapshot(store:Store|undefined,slug:string,country:string,read:()=>Promise<DestinationLookup>,now:()=>number=Date.now):Promise<DestinationLookup>{
 const key=detailSnapshotKey(slug,country);
 if(!store||!key)return read();
 const old=await previous(store,key,slug,country,now());
 if(old&&now()-old.at<FRESH)return {status:"found",row:old.row};
 let result:DestinationLookup;
 try{result=await read();}
 catch(error){
  if(error instanceof TransientDestinationRead&&old&&now()-old.at<RETAIN)return {status:"found",row:old.row,snapshotAt:old.at};
  throw error;
 }
 try{
  const row=result.status==="found"?projectDestinationSnapshotRow(result.row,slug,country):null;
  if(!row){await store.delete(key);return result;}
  const body=JSON.stringify(row),bytes=new TextEncoder().encode(body).length;
  if(bytes>MAX){await store.delete(key);return result;}
  await store.put(key,new Response(body,{headers:{"content-type":"application/json","content-length":String(bytes),"cache-control":"public, max-age=3600","x-gth-snapshot-at":String(now())}}));
 }catch{/* Cache is an optimization, never a prerequisite for a successful source read. */}
 return result;
}
