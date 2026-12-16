import "server-only";
import {LIMIT_SCRIPT} from "@/lib/security/rate-limit";
import {LEAGUES,LEAGUE_KEYS,TTL,providerCost,record,isLeague,validFeed,type Snapshot,type Match,type Insight,type League,type Feed} from "./core";
import type {ProviderMetadata} from "./providers/odds";

const prefix="{gth:sports:v1}";
const key=(suffix:string)=>prefix+":"+suffix;
const snapshotKey=(league:League,feed:Feed)=>key("snapshot:"+league+":"+feed);
const feeds=LEAGUE_KEYS.flatMap(league=>(["odds","scores"] as const).filter(feed=>validFeed(league,feed)).map(feed=>({league,feed})));
export const MAX_BUDGET=100;
export function productionSports(){return process.env.VERCEL_ENV==="production"&&process.env.GTH_PUBLIC_LAUNCH_ENABLED==="true"&&process.env.GTH_CLOUDFLARE_INGRESS==="1";}
function redisConfig(){
  const raw=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
  if(!raw||!token)return null;
  try{const url=new URL(raw);
    return url.protocol==="https:"&&url.hostname.endsWith(".upstash.io")&&!url.port&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==="/"?{url,token}:null;
  }catch{return null;}
}
async function redis(command:(string|number)[]):Promise<unknown>{
  const config=redisConfig();if(!config)throw new Error("Sports protection unavailable");
  try{
    const res=await fetch(config.url,{method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.token},body:JSON.stringify(command)});
    if(!res.ok){void res.body?.cancel().catch(()=>{});throw new Error();}
    const payload=record(await res.json());
    if(!payload||payload.error||!("result" in payload))throw new Error();
    return payload.result;
  }catch{throw new Error("Sports protection unavailable");}
}
// Explicit owner initialization ONLY. No expiry, no monthly rollover, no app reset.
// A missing/invalid ledger never creates new allowance during a refresh.
const INITIALIZE=String.raw`
if redis.call('EXISTS',KEYS[1])~=0 then return 0 end
local cap=tonumber(ARGV[1])
if not cap or cap<1 or cap>100 or cap%1~=0 then return 0 end
redis.call('HSET',KEYS[1],'cap',cap,'spent',0)
return 1
`;
// Global serialization + per-feed cooldown + irreversible worst-case reservation.
// An ambiguous timeout is charged; no retries/refunds. All keys share one hash tag.
export const CLAIM_SCRIPT=String.raw`
local cap=tonumber(redis.call('HGET',KEYS[1],'cap') or '')
local spent=tonumber(redis.call('HGET',KEYS[1],'spent') or '')
local cost=tonumber(ARGV[1])
if not cap or not spent or cap<1 or cap>100 or cap%1~=0 or spent<0 or spent%1~=0 or not cost or cost<1 or cost>2 or cost%1~=0 or spent+cost>cap then return 0 end
if redis.call('EXISTS',KEYS[2],KEYS[3],KEYS[4])>0 then return 0 end
redis.call('HINCRBY',KEYS[1],'spent',cost)
redis.call('SET',KEYS[2],'1','EX',60)
redis.call('SET',KEYS[3],'1','EX',tonumber(ARGV[2]))
-- Provision the circuit before any upstream call. A crash or failed Redis
-- write cannot accidentally reopen the allowance after the short lock expires.
redis.call('SET',KEYS[4],ARGV[3],'EX',86400)
return 1
`;
export async function initializeBudget(cap:number):Promise<boolean>{
  if(!productionSports()||!Number.isInteger(cap)||cap<1||cap>MAX_BUDGET)return false;
  return await redis(["EVAL",INITIALIZE,1,key("budget"),cap])===1;
}
const validClaim=(token:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(token);
export async function claimRefresh(league:League,feed:Feed,token:string):Promise<boolean>{
  if(!productionSports()||!validFeed(league,feed)||!validClaim(token))return false;
  // Reuse the existing tested atomic limiter script, with a dedicated sports
  // operator namespace instead of altering the shared fixed LimitScope union.
  const limited=await redis(["EVAL",LIMIT_SCRIPT,2,key("operator:minute"),key("operator:day"),2,60,12,86400]);
  if(!Array.isArray(limited)||limited.length!==2||limited[0]!==1||limited[1]!==0)return false;
  return await redis(["EVAL",CLAIM_SCRIPT,4,key("budget"),key("refresh-lock"),key("cooldown:"+league+":"+feed),key("circuit"),providerCost(feed),TTL[feed],token])===1;
}
const FINISH_CIRCUIT=String.raw`
if redis.call('GET',KEYS[1])~=ARGV[1] then return 0 end
if ARGV[2]=='success' then return redis.call('DEL',KEYS[1]) end
return redis.call('EXPIRE',KEYS[1],86400)
`;
export async function finishCircuit(token:string,success:boolean){
  if(!validClaim(token))throw new Error("Sports protection unavailable");
  if(await redis(["EVAL",FINISH_CIRCUIT,1,key("circuit"),token,success?"success":"failure"])!==1)throw new Error("Sports protection unavailable");
}
type Store={snapshots:Snapshot[];metadata:ProviderMetadata|null};
const empty=():Store=>({snapshots:[],metadata:null});
function parse(value:unknown):unknown{
  if(typeof value!=="string")return value;
  try{return JSON.parse(value);}catch{return null;}
}
function safeName(v:unknown):v is string{
  return typeof v==="string"&&v.length>=1&&v.length<=100&&!/[\p{Cc}\p{Cf}<>]/u.test(v);
}
function timestamp(v:unknown):v is number{
  return typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=Date.now()+60000;
}
function decodeInsight(raw:unknown,home:string,away:string,league:League):Insight|null{
  const v=record(raw);
  if(!v||typeof v.books!=="number"||!Number.isInteger(v.books)||v.books<1||v.books>80||!Array.isArray(v.outcomes))return null;
  const names=league.startsWith("soccer_")||league==="cricket_test_match"?[home,away,"Draw"]:[home,away];
  if(v.outcomes.length!==names.length||new Set(names).size!==names.length)return null;
  const outcomes:Insight["outcomes"]=[];
  for(const name of names){
    const rows=v.outcomes.map(record).filter(o=>o?.name===name);
    const o=rows[0];
    if(rows.length!==1||!o||typeof o.decimal!=="number"||!Number.isFinite(o.decimal)||o.decimal<=1||o.decimal>1000||typeof o.probability!=="number"||!Number.isFinite(o.probability)||o.probability<=0||o.probability>=1)return null;
    outcomes.push({name,decimal:o.decimal,probability:o.probability});
  }
  if(Math.abs(outcomes.reduce((n,o)=>n+o.probability,0)-1)>1e-8)return null;
  return {books:v.books,outcomes};
}
function decodeSnapshot(value:unknown,league:League,feed:Feed):Snapshot|null{
  const s=record(parse(value));
  if(!s||s.league!==league||s.feed!==feed||!timestamp(s.fetchedAt)||!Array.isArray(s.matches)||s.matches.length>24)return null;
  const matches:Match[]=[];
  const ids=new Set<string>();
  for(const row of s.matches){
    const m=record(row);
    if(!m||m.league!==league||m.source!=="provider"||typeof m.id!=="string"||! /^[a-f0-9]{32}$/.test(m.id)||ids.has(m.id)||!safeName(m.home)||!safeName(m.away)||m.home===m.away||typeof m.start!=="string"||!Number.isFinite(Date.parse(m.start))||!Array.isArray(m.scores))return null;
    const home=m.home,away=m.away,scoreTime=m.scoreUpdatedAt===null?null:timestamp(m.scoreUpdatedAt)&&m.scoreUpdatedAt<=s.fetchedAt+60000?m.scoreUpdatedAt:null;
    const scores:Match["scores"]=[];
    if(feed==="scores"&&m.scores.length===2){
      for(const rawScore of m.scores){
        const score=record(rawScore);
        if(!score||(score.name!==home&&score.name!==away)||typeof score.score!=="string"||! /^\d{1,4}$/.test(score.score))return null;
        scores.push({name:score.name as string,score:score.score});
      }
      if(new Set(scores.map(score=>score.name)).size!==2)return null;
    }else if(m.scores.length!==0)return null;
    const start=new Date(m.start).toISOString();
    let status:Match["status"]="unknown";
    if(m.status==="upcoming"&&Date.parse(start)>s.fetchedAt)status="upcoming";
    if(feed==="scores"&&m.status==="results"&&Date.parse(start)<=s.fetchedAt)status="results";
    if(feed==="scores"&&m.status==="live"&&scores.length===2&&scoreTime!==null&&Date.parse(start)<=s.fetchedAt&&s.fetchedAt-scoreTime<=TTL.scores*1000)status="live";
    // Construct the public object field by field. Cached URLs, venue claims,
    // arbitrary extra fields and odds from a scores feed are never forwarded.
    matches.push({id:m.id,league,group:LEAGUES[league].group,label:LEAGUES[league].label,title:home+" vs "+away,home,away,start,dateOnly:false,status,source:"provider",updatedAt:s.fetchedAt,
      scoreUpdatedAt:feed==="scores"?scoreTime:null,oddsUpdatedAt:feed==="odds"?s.fetchedAt:null,scores:status==="live"||status==="results"?scores:[],
      insight:feed==="odds"?decodeInsight(m.insight,home,away,league):null,venueSlug:null,sourceUrl:null});
    ids.add(m.id);
  }
  return {league,feed,fetchedAt:s.fetchedAt,matches};
}
function decodeMeta(value:unknown):ProviderMetadata|null{
  const m=record(parse(value));
  return m&&Array.isArray(m.active)&&m.active.every(isLeague)&&timestamp(m.fetchedAt)?{active:m.active as League[],fetchedAt:m.fetchedAt}:null;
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
      if(v&&Array.isArray(v.snapshots)&&v.snapshots.length<=feeds.length&&timestamp(v.cachedAt)&&v.cachedAt<=Date.now()&&Date.now()-v.cachedAt<TTL.read*1000){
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
