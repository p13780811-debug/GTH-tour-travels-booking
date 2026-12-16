import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {parseArgs} from "node:util";

export const SECONDARY="https://tywrjpivrwvrkugwfera.supabase.co";
const SUPPLIER="https://api.liteapi.travel/v3.0/data/hotels";
const WEEK=7*86400000;
export const HUBS=Object.freeze([
 ["HND","JP","Tokyo"],["BOM","IN","Mumbai"],["GOI","IN","Goa"],
 ["CCU","IN","Kolkata"],["DEL","IN","Delhi"],["BKK","TH","Bangkok"],
 ["DXB","AE","Dubai"],["SIN","SG","Singapore"],["LHR","GB","London"],
 ["RTM","NL","Rotterdam"],["AMS","NL","Amsterdam"],["JFK","US","New York"],
 ["IST","TR","Istanbul"],["HKG","HK","Hong Kong"],["DOH","QA","Doha"],
 ["SYD","AU","Sydney"],["KUL","MY","Kuala Lumpur"],["CDG","FR","Paris"]
].map(Object.freeze));
const PHOTO_HOSTS=new Set(["static.cupid.travel","digital.ihg.com"]);
const normal=s=>String(s).normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");
const clean=(s,max)=>typeof s==="string"?s.replace(/<[^>]*>/g,"").replace(/[\x00-\x1f\x7f]/g,"").trim().slice(0,max):"";
function labels(city){return city==="Delhi"?["delhi","new delhi"]:city==="Mumbai"?["mumbai","bombay"]:[normal(city)];}
function coords(lat,lon){return typeof lat==="number"&&Number.isFinite(lat)&&Math.abs(lat)<=90&&typeof lon==="number"&&Number.isFinite(lon)&&Math.abs(lon)<=180;}
function distance(lat,lon,a,b){const rad=Math.PI/180;const h=Math.sin((a-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(a*rad)*Math.sin((b-lon)*rad/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));}
export function planHubs(rows){
 if(!Array.isArray(rows)||rows.length<3500)throw Error("Airport reference incomplete");
 const map=new Map(rows.map(row=>[row[0],row]));
 return HUBS.map(([iata,country,city])=>{const row=map.get(iata);if(!row||row[3]!==country||!coords(row[4],row[5]))throw Error("Airport identity mismatch");return {iata,country,city,key:normal(city),lat:row[4],lon:row[5]};});
}
function validateCityLimit(value){
 const limit=Number(value);
 if(!Number.isSafeInteger(limit)||limit<1||limit>HUBS.length||String(limit)!==String(value)){
  throw new ConfigurationError(`City limit must be an integer from 1 to ${HUBS.length}.`);
 }
 return limit;
}
function photoUrl(raw){
 if(typeof raw!=="string"||raw.length>2048||/placeholder|no[-_]?image|default[-_]?hotel/i.test(raw))return null;
 try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&PHOTO_HOSTS.has(u.hostname)&&!u.pathname.endsWith("/")?u:null;}catch{return null;}
}
export function selectCandidates(input,hub){
 if(!input||!Array.isArray(input.data)||input.data.length>24)throw Error("Invalid metadata response");
 const names=labels(hub.city),ids=new Set(),photos=new Set(),out=[];
 for(const p of input.data){
  if(!p||typeof p!=="object"||typeof p.country!=="string"||p.country.toUpperCase()!==hub.country||typeof p.id!=="string"||!/^lp[0-9a-f]{5,32}$/.test(p.id)||ids.has(p.id))continue;
  const name=clean(p.name,160),city=clean(p.city,100);
  if(name.length<3||!names.includes(normal(city))||!coords(p.latitude,p.longitude)||distance(hub.lat,hub.lon,p.latitude,p.longitude)>150)continue;
  const image=photoUrl(p.main_photo);if(!image)continue;
  const identity=image.origin+image.pathname;if(photos.has(identity))continue;
  ids.add(p.id);photos.add(identity);
  out.push({id:p.id,name,city,country:hub.country,address:clean(p.address,240),image:image.href,...(Number.isSafeInteger(p.hotelTypeId)&&p.hotelTypeId>0&&p.hotelTypeId<=10000?{hotelTypeId:p.hotelTypeId}:{}),stars:Number.isInteger(p.stars)&&p.stars>=1&&p.stars<=5?p.stars:null,latitude:p.latitude,longitude:p.longitude});
 }
 return out;
}
async function bodyJson(response,max){
 if(!response.ok||Number(response.headers.get("content-length")||0)>max)throw Error("Bounded request failed");
 const reader=response.body?.getReader();if(!reader)throw Error("Missing response body");
 const chunks=[];let length=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>max)throw Error("Response exceeds limit");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 return JSON.parse(Buffer.concat(chunks,length).toString("utf8"));
}
async function photoWorks(fetcher,image){
 try{
  const u=photoUrl(image);if(!u)return false;
  const response=await fetcher(u,{method:"GET",headers:{Range:"bytes=0-1023",Accept:"image/*"},redirect:"error",credentials:"omit",signal:AbortSignal.timeout(5000)});
  if(!response.ok||!/^image\/(?:jpeg|png|webp|gif|avif)(?:;|$)/i.test(response.headers.get("content-type")||"")){await response.body?.cancel().catch(()=>{});return false;}
  const reader=response.body?.getReader();if(!reader)return false;
  try{
   const signature=Buffer.alloc(32);
   let length=0;
   while(length<signature.length){
    const {value,done}=await reader.read();
    if(done)break;
    const take=Math.min(value.length,signature.length-length);
    signature.set(value.subarray(0,take),length);
    length+=take;
   }
   const bytes=signature.subarray(0,length);
   const mime=response.headers.get("content-type").split(";")[0].toLowerCase();
   if(mime==="image/jpeg")return bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
   if(mime==="image/png")return bytes.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"));
   if(mime==="image/gif")return /^GIF8[79]a$/.test(bytes.toString("ascii",0,6));
   if(mime==="image/webp")return bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP";
   return mime==="image/avif"&&bytes.toString("ascii",4,8)==="ftyp"&&/(?:avif|avis)/.test(bytes.toString("ascii",8));
  }finally{await reader.cancel().catch(()=>{});}
 }catch{return false;}
}
export async function verifyCandidatePhotos(candidates,fetcher=fetch){
 const profiles=[];
 let checked=0;
 for(const item of candidates.slice(0,24)){
  checked++;
  if(await photoWorks(fetcher,item.image))profiles.push(item);
  if(profiles.length===8)break;
 }
 return {profiles,checked};
}
class ConfigurationError extends Error{}
function config(env){
 if(env.GTH_NUITEE_CONTENT_ONLY_APPROVED!=="1")throw new ConfigurationError("Explicit account content-only approval required: set GTH_NUITEE_CONTENT_ONLY_APPROVED=1.");
 if(env.GTH_SECONDARY_SUPABASE_URL!==SECONDARY)throw new ConfigurationError("Secondary project only: check GTH_SECONDARY_SUPABASE_URL.");
 const key=env.GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY,supplierKey=env.NUITEE_PRODUCTION_API_KEY;
 const missing=["GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY","NUITEE_PRODUCTION_API_KEY"].filter(name=>!env[name]?.trim());
 if(missing.length)throw new ConfigurationError("Missing server-side secret(s): "+missing.join(", "));
 if(!key.startsWith("sb_secret_")){
  let claims;try{claims=JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString("utf8"));}catch{throw Error("Invalid secondary credential");}
  if(claims.role!=="service_role"||claims.ref!=="tywrjpivrwvrkugwfera")throw Error("Secondary service-role credential required");
 }
 const headers={apikey:key,Accept:"application/json","Content-Type":"application/json"};
 if(!key.startsWith("sb_secret_"))headers.Authorization="Bearer "+key;
 return {headers,supplierKey};
}
export async function renew({env=process.env,fetcher=fetch,rows,apply=false,cityLimit=HUBS.length,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const limit=validateCityLimit(cityLimit);
 const plan=planHubs(rows??JSON.parse(await readFile(new URL("../public/reference/worldwide-airports.json",import.meta.url),"utf8"))).slice(0,limit);
 const report={mode:apply?"apply":"dry-run",planned:plan.length,supplierRequests:0,photoRequests:0,written:0,profiles:0,skipped:0,failed:0,stopped:false,failures:[]};
 if(!apply)return report; // No network, no credentials, no writes in dry-run.
 const {headers,supplierKey}=config(env);
 const db=(path,init={})=>fetcher(SECONDARY+"/rest/v1/"+path,{...init,headers:{...headers,...init.headers},redirect:"error",credentials:"omit",signal:AbortSignal.timeout(10000)});
 const old=await bodyJson(await db("gth_hotel_content_snapshots?select=country_code,city_key,checked_at,profiles&limit=151"),2000000);
 if(!Array.isArray(old)||old.length>150)throw Error("Catalog read failed closed");
 const previous=new Map(old.map(row=>[row.country_code+":"+row.city_key,row]));
 for(const hub of plan){
  const existing=previous.get(hub.country+":"+hub.key);
  if(existing&&Number.isFinite(Date.parse(existing.checked_at))&&now()-Date.parse(existing.checked_at)<WEEK){report.skipped++;continue;}
  // Atomic rolling seven-day lease is durable even if the supplier fails.
  // The RPC also rejects every city not in this fixed 18-hub allowlist.
  let reserved;
  try{reserved=await bodyJson(await db("rpc/reserve_gth_hotel_catalog_refresh",{method:"POST",body:JSON.stringify({p_country:hub.country,p_city_key:hub.key})}),1024);}
  catch{report.failures.push({hub:hub.iata,stage:"secondary lease"});report.failed++;report.stopped=true;break;}
  if(reserved===false){report.skipped++;continue;}
  if(reserved!==true||report.supplierRequests>=limit){report.failures.push({hub:hub.iata,stage:"reservation or request limit"});report.failed++;report.stopped=true;break;}
  if(report.supplierRequests>0)await sleep(7000); // <= 9 calls/minute; no retries.
  report.supplierRequests++;
  let candidates,status;
  try{
   const url=new URL(SUPPLIER);url.search=new URLSearchParams({countryCode:hub.country,cityName:hub.city,limit:"24",offset:"0"}).toString();
   const response=await fetcher(url,{method:"GET",headers:{Accept:"application/json","X-API-Key":supplierKey},redirect:"error",credentials:"omit",signal:AbortSignal.timeout(10000),cache:"no-store"});
   status=response.status;
   candidates=selectCandidates(await bodyJson(response,512000),hub);
  }catch{report.failures.push({hub:hub.iata,stage:"hotel metadata",status});report.failed++;report.stopped=true;break;}
  const {profiles:verified,checked}=await verifyCandidatePhotos(candidates,fetcher);
  report.photoRequests+=checked;
  // Never replace good metadata with an empty or smaller degraded snapshot.
  if(verified.length<Math.max(4,Array.isArray(existing?.profiles)?existing.profiles.length:0)){
   report.failures.push({hub:hub.iata,stage:"verified photo minimum",candidates:candidates.length,verified:verified.length});
   report.failed++;continue;
  }
  try{
   const response=await db("gth_hotel_content_snapshots?on_conflict=country_code,city_key",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({country_code:hub.country,city_key:hub.key,city:hub.city,profiles:verified,checked_at:new Date(now()).toISOString()})});
   if(!response.ok)throw Error("Snapshot write failed");
   await response.body?.cancel().catch(()=>{});
   report.written++;report.profiles+=verified.length;
  }catch{report.failures.push({hub:hub.iata,stage:"secondary write"});report.failed++;report.stopped=true;break;}
 }
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const {values}=parseArgs({options:{apply:{type:"boolean",default:false},"city-limit":{type:"string",default:String(HUBS.length)}}});
  const report=await renew({apply:values.apply,cityLimit:values["city-limit"]});
  console.log(JSON.stringify(report));
  if(report.failed)process.exitCode=1;
 }catch(error){console.error(error instanceof ConfigurationError?error.message:"Hotel catalog renewal stopped safely. Check CLI options, the secondary connection and lease schema.");process.exitCode=1;}
}
