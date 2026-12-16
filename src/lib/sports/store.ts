import "server-only";
import {LIMIT_SCRIPT} from "@/lib/security/rate-limit";
import {LEAGUE_KEYS,TTL,providerCost,record,isLeague,validFeed,type Snapshot,type League,type Feed} from "./core";
import type {ProviderMetadata} from "./providers/odds";

const prefix="{gth:sports:v1}";
const key=(suffix:string)=>prefix+":"+suffix;
const snapshotKey=(league:League,feed:Feed)=>key("snapshot:"+league+":"+feed);
const feeds=LEAGUE_KEYS.flatMap(league=>(["odds","scores"] as const).filter(feed=>validFeed(league,feed)).map(feed=>({league,feed})));
export const MAX_BUDGET=100;
export function productionSports(){return process.env.VERCEL_ENV==="production"&&process.env.GTH_PUBLIC_LAUNCH_ENABLED==="true";}
function redisConfig(){
  const raw=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
  if(!raw||!token)return null;
  try{const url=new URL(raw);
    return url.protocol==="https:"&&url.hostname.endsWith(".upstash.io")&&!url.port&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==="/"?{url,token}:null;
  }catch{return null;}
}
async function redis(command:(string|number)[]):Promise<unknown>{
  const config=redisConfig();if(!config)throw new Error("Sports protection unavailable");
  const res=await fetch(config.url,{method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.token},body:JSON.stringify(command)});
  if(!res.ok)throw new Error("Sports protection unavailable");
  const payload=record(await res.json());
  if(!payload||payload.error||!("result" in payload))throw new Error("Sports protection unavailable");
  return payload.result;
}
// Explicit owner initialization ONLY. No expiry, no monthly rollover, no app reset.
// A missing/invalid ledger never creates new allowance during a refresh.
const INITIALIZE=String.raw`
if redis.call('EXISTS',KEYS[1])~=0 then return 0 end
local cap=tonumber(ARGV[1])
if not cap or cap<1 or cap>100 then return 0 end
redis.call('HSET',KEYS[1],'cap',cap,'spent',0)
return 1
`;
// Global serialization + per-feed cooldown + irreversible worst-case reservation.
// An ambiguous timeout is charged; no retries/refunds. All keys share one hash tag.
export const CLAIM_SCRIPT=String.raw`
local cap=tonumber(redis.call('HGET',KEYS[1],'cap') or '')
local spent=tonumber(redis.call('HGET',KEYS[1],'spent') or '')
local cost=tonumber(ARGV[1])
if not cap or not spent or cap<1 or cap>100 or spent<0 or not cost or cost<1 or cost>2 or spent+cost>cap then return 0 end
if redis.call('EXISTS',KEYS[2],KEYS[3],KEYS[4])>0 then return 0 end
redis.call('HINCRBY',KEYS[1],'spent',cost)
redis.call('SET',KEYS[2],'1','EX',60)
redis.call('SET',KEYS[3],'1','EX',tonumber(ARGV[2]))
return 1
`;
export async function initializeBudget(cap:number):Promise<boolean>{
  if(!productionSports()||!Number.isInteger(cap)||cap<1||cap>MAX_BUDGET)return false;
  return await redis(["EVAL",INITIALIZE,1,key("budget"),cap])===1;
}
export async function claimRefresh(league:League,feed:Feed):Promise<boolean>{
  if(!productionSports()||!validFeed(league,feed))return false;
  // Reuse the existing tested atomic limiter script, with a dedicated sports
  // operator namespace instead of altering the shared fixed LimitScope union.
  const limited=await redis(["EVAL",LIMIT_SCRIPT,2,key("operator:minute"),key("operator:day"),2,60,12,86400]);
  if(!Array.isArray(limited)||limited.length!==2||limited[0]!==1||limited[1]!==0)return false;
  return await redis(["EVAL",CLAIM_SCRIPT,4,key("budget"),key("refresh-lock"),key("cooldown:"+league+":"+feed),key("circuit"),providerCost(feed),TTL[feed]])===1;
}
export async function tripCircuit(){await redis(["SET",key("circuit"),"1","EX",86400]);}
type Store={snapshots:Snapshot[];metadata:ProviderMetadata|null};
const empty=():Store=>({snapshots:[],metadata:null});
function parse(value:unknown):unknown{
  if(typeof value!=="string")return value;
  try{return JSON.parse(value);}catch{return null;}
}
function decodeSnapshot(value:unknown,league:League,feed:Feed):Snapshot|null{
  const s=record(parse(value));
  if(!s||s.league!==league||s.feed!==feed||typeof s.fetchedAt!=="number"||!Number.isFinite(s.fetchedAt)||!Array.isArray(s.matches)||s.matches.length>24)return null;
  // Only the normalized server adapter writes these keys; reject structurally damaged snapshots.
  if(s.matches.some(v=>{const m=record(v);return !m||m.league!==league||m.source!=="provider"||typeof m.id!=="string"||! /^[a-f0-9]{32}$/.test(m.id)||typeof m.title!=="string"||typeof m.home!=="string"||typeof m.away!=="string"||typeof m.start!=="string"||!Number.isFinite(Date.parse(m.start))||!Array.isArray(m.scores)||!["upcoming","live","results","unknown"].includes(String(m.status));}))return null;
  return s as unknown as Snapshot;
}
function decodeMeta(value:unknown):ProviderMetadata|null{
  const m=record(parse(value));
  return m&&Array.isArray(m.active)&&m.active.every(isLeague)&&typeof m.fetchedAt==="number"&&Number.isFinite(m.fetchedAt)?{active:m.active as League[],fetchedAt:m.fetchedAt}:null;
}
let memory:{until:number;value:Store}|null=null;
let pending:Promise<Store>|null=null;
// Existing public-edge-cache.ts only accepts fixed routes. An isolated,
// fixed-key regional snapshot cache avoids changing its shared allowlist.
type Regional=Pick<Cache,"match"|"put"|"delete">;
function regional():Regional|undefined{
  if(process.env.GTH_CLOUDFLARE_INGRESS!=="1")return undefined;
  return (globalThis as typeof globalThis&{caches?:CacheStorage&{default?:Regional}}).caches?.default;
}
const edgeKey=()=>new Request("https://www.gthproglobal.com/__gth_sports_public_snapshot_v1");
async function readStore():Promise<Store>{
  const cache=regional();
  try{
    const hit=await cache?.match(edgeKey());
    if(hit?.ok){
      const v=record(await hit.json());
      if(v&&Array.isArray(v.snapshots)&&v.snapshots.length<=feeds.length&&typeof v.cachedAt==="number"&&Date.now()-v.cachedAt<TTL.read*1000){
        const snapshots=v.snapshots.flatMap(s=>{const x=record(s);return x&&isLeague(x.league)&&validFeed(x.league,x.feed)?[decodeSnapshot(x,x.league,x.feed)].filter((y):y is Snapshot=>y!==null):[];});
        return {snapshots,metadata:decodeMeta(v.metadata)};
      }
    }
  }catch{/* Regional cache is optional, never authorizes provider calls. */}
  try{
    const rows=await redis(["MGET",...feeds.map(f=>snapshotKey(f.league,f.feed)),key("metadata")]);
    if(!Array.isArray(rows)||rows.length!==feeds.length+1)return empty();
    const snapshots=feeds.flatMap((f,i)=>{const s=decodeSnapshot(rows[i],f.league,f.feed);return s?[s]:[];});
    const value={snapshots,metadata:decodeMeta(rows[feeds.length])};
    const json=JSON.stringify({...value,cachedAt:Date.now()});
    if(cache&&new TextEncoder().encode(json).length<=512000){
      try{await cache.put(edgeKey(),new Response(json,{headers:{"Content-Type":"application/json","Cache-Control":"public, max-age="+TTL.read}}));}catch{/* optional */}
    }
    return value;
  }catch{return memory?.value??empty();}
}
export async function readSportsStore():Promise<Store>{
  // Preview/build/local visits do not touch Redis or the supplier.
  if(!productionSports()||!redisConfig())return empty();
  if(memory&&memory.until>Date.now())return memory.value;
  if(!pending)pending=readStore().then(value=>{memory={until:Date.now()+TTL.read*1000,value};return value;}).finally(()=>{pending=null;});
  return pending;
}
export async function writeMetadata(metadata:ProviderMetadata){
  if(await redis(["SET",key("metadata"),JSON.stringify(metadata),"EX",TTL.metadata])!=="OK")throw new Error("Snapshot store unavailable");
}
export async function writeSnapshot(snapshot:Snapshot){
  const json=JSON.stringify(snapshot);
  if(new TextEncoder().encode(json).length>64000)throw new Error("Snapshot too large");
  if(await redis(["SET",snapshotKey(snapshot.league,snapshot.feed),json,"EX",TTL.stale])!=="OK")throw new Error("Snapshot store unavailable");
  memory=null;
  try{await regional()?.delete(edgeKey());}catch{/* Other regions expire within five minutes. */}
}
