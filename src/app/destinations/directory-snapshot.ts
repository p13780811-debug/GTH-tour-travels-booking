import {DirectorySourceUnavailable} from "./directory-read-recovery.ts";

export type DirectoryRow={name:string;slug:string;description:string|null;country:string|null;country_code:string|null};
type Store=Pick<Cache,"match"|"put"|"delete">;
type Result={rows:DirectoryRow[];snapshotAt:number|null};
const FRESH=600_000, RETAIN=3_600_000, MAX_BYTES=32_768;
export function regionalDirectoryCache():Store|undefined {
 if(process.env.GTH_CLOUDFLARE_INGRESS!=="1"||process.env.VERCEL_ENV!=="production"||process.env.GTH_PUBLIC_LAUNCH_ENABLED!=="true")return undefined;
 return (globalThis as typeof globalThis&{caches?:CacheStorage&{default?:Store}}).caches?.default;
}
export function directorySnapshotKey(page:number,country:string,region:string,sort:string):Request|null {
 // At most two exact keys per region. No cookie, user, language, filter,
 // arbitrary query, identity detail, booking availability or private record.
 if(country||region||sort!=="name"||![1,2].includes(page))return null;
 return new Request("https://www.gthproglobal.com/__gth_directory_public_snapshot_v1/"+page);
}
function project(rows:unknown):DirectoryRow[]|null {
 if(!Array.isArray(rows)||rows.length<1||rows.length>19)return null;
 const seen=new Set<string>(),out:DirectoryRow[]=[];
 for(const raw of rows){
  if(!raw||typeof raw!=="object")return null;
  const p=raw as Record<string,unknown>;
  if(typeof p.name!=="string"||!p.name.trim()||p.name.length>120||typeof p.slug!=="string"||p.slug.length>140||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||
    !(p.country===null||typeof p.country==="string"&&p.country.length<=140)||
    !(p.country_code===null||typeof p.country_code==="string"&&/^[A-Z]{2}$/.test(p.country_code))||
    !(p.description===null||typeof p.description==="string"))return null;
  const key=p.slug+"|"+p.country+"|"+p.country_code;
  if(seen.has(key))return null;seen.add(key);
  out.push({name:p.name,slug:p.slug,country:p.country as string|null,country_code:p.country_code as string|null,description:typeof p.description==="string"?p.description.slice(0,280):null});
 }
 return out;
}
async function readStored(store:Store,key:Request,now:number){
 try{
  const hit=await store.match(key);if(!hit||hit.status!==200||hit.headers.has("set-cookie")||hit.headers.get("content-type")!=="application/json"||!hit.body)return null;
  const at=Number(hit.headers.get("x-gth-snapshot-at")),age=now-at;
  if(!Number.isSafeInteger(at)||at<=0||age<0||age>=RETAIN)return null;
  const length=Number(hit.headers.get("content-length"));
  if(!Number.isSafeInteger(length)||length<1||length>MAX_BYTES)return null;
  const reader=hit.body.getReader();let size=0;const decoder=new TextDecoder();let body="";
  try{
   for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;
    if(size>MAX_BYTES){void reader.cancel().catch(()=>{});return null;}body+=decoder.decode(value,{stream:true});}
   if(size!==length)return null;body+=decoder.decode();
  }finally{reader.releaseLock();}
  const rows=project(JSON.parse(body));return rows?{rows,at}:null;
 }catch{return null;}
}
export async function readRegionalDirectory(
 store:Store|undefined,key:Request|null,readFresh:()=>Promise<DirectoryRow[]>,now:()=>number=Date.now,
):Promise<Result>{
 if(!store||!key)return {rows:await readFresh(),snapshotAt:null};
 const previous=await readStored(store,key,now());
 if(previous&&now()-previous.at<FRESH)return {rows:previous.rows,snapshotAt:null};
 let rows:DirectoryRow[];
 try{rows=await readFresh();}
 catch(error){
  // Never serve stale on authorization, configuration, validation, quota
  // or a confirmed empty result. Do not prolong the original retention.
  if(error instanceof DirectorySourceUnavailable&&previous&&now()-previous.at<RETAIN)return {rows:previous.rows,snapshotAt:previous.at};
  throw error;
 }
 try{
  const checked=project(rows);
  if(checked){
   const body=JSON.stringify(checked),bytes=new TextEncoder().encode(body).length;
   if(bytes<=MAX_BYTES){
    await store.put(key,new Response(body,{headers:{"content-type":"application/json","content-length":String(bytes),"cache-control":"public, max-age=3600","x-gth-snapshot-at":String(now())}}));
   }else await store.delete(key);
  }else await store.delete(key); // no negative or malformed cache entries
 }catch{/* Cache I/O failure must never invalidate a successful source read. */}
 return {rows,snapshotAt:null};
}
