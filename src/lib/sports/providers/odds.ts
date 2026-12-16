import "server-only";
import {LEAGUE_KEYS,TTL,canSpend,normalizeFeed,providerCost,record,validFeed,type League,type Feed,type Snapshot} from "../core";

export type ProviderMetadata={active:League[];fetchedAt:number};
export interface SportsProvider {
  metadata():Promise<{catalog:ProviderMetadata;remaining:number}>;
  load(league:League,feed:Feed,remaining:number):Promise<{snapshot:Snapshot;remaining:number}>;
}
const origin="https://api.the-odds-api.com";
function count(header:string|null):number{
  if(header===null||! /^\d{1,9}$/.test(header))throw new Error("Quota evidence unavailable");
  return Number(header);
}
async function body(response:Response):Promise<unknown>{
  const reader=response.body?.getReader();
  if(!reader)throw new Error("Empty provider response");
  const chunks:Uint8Array[]=[];let length=0;
  try{
    while(true){
      const item=await reader.read();
      if(item.done)break;
      length+=item.value.byteLength;
      if(length>2_000_000){void reader.cancel().catch(()=>{});throw new Error("Provider payload too large");}
      chunks.push(item.value);
    }
    const bytes=new Uint8Array(length);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return JSON.parse(new TextDecoder().decode(bytes));
  }finally{reader.releaseLock();}
}
export function oddsProvider():SportsProvider|null{
  const key=process.env.ODDS_API_KEY;
  if(!key||key.length>256||! /^[A-Za-z0-9_-]+$/.test(key))return null;
  async function request(path:string,params:Record<string,string>){
    const url=new URL(path,origin);
    url.search=new URLSearchParams({...params,apiKey:key!}).toString();
    // No Next.js fetch cache containing credential-bearing URLs; no retry or redirect.
    // Never propagate a fetch/JSON exception, URL, headers, body or error cause.
    // The upstream authenticates via query parameter; do not log this URL.
    try{
      const response=await fetch(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
      if(!response.ok){void response.body?.cancel().catch(()=>{});throw new Error();}
      try{
        const remaining=count(response.headers.get("x-requests-remaining"));
        const used=count(response.headers.get("x-requests-last"));
        return {payload:await body(response),remaining,used};
      }catch{void response.body?.cancel().catch(()=>{});throw new Error();}
    }catch{throw new Error("Provider unavailable");}
  }
  return {
    async metadata(){
      // The documented sports metadata endpoint consumes no Odds API credits.
      const r=await request("/v4/sports",{});
      if(r.used!==0||!Array.isArray(r.payload))throw new Error("Metadata quota evidence unavailable");
      const active=new Set(r.payload.map(record).filter(v=>v?.active===true).map(v=>v?.key));
      return {catalog:{active:LEAGUE_KEYS.filter(k=>active.has(k)),fetchedAt:Date.now()},remaining:r.remaining};
    },
    async load(league,feed,remaining){
      if(!LEAGUE_KEYS.includes(league)||!validFeed(league,feed)||!canSpend(remaining,providerCost(feed)))throw new Error("Provider budget unavailable");
      const params:Record<string,string>=feed==="odds"?{regions:"uk",markets:"h2h",oddsFormat:"decimal",dateFormat:"iso"}:{daysFrom:"1",dateFormat:"iso"};
      const r=await request("/v4/sports/"+league+"/"+feed,params);
      if(r.used>providerCost(feed)||r.remaining>remaining||r.remaining<25)throw new Error("Unexpected provider quota");
      const snapshot=normalizeFeed(r.payload,league,feed,Date.now());
      return {snapshot,remaining:r.remaining};
    },
  };
}
// Metadata lifetime is enforced in the snapshot store, not on credential-bearing fetches.
export const PROVIDER_METADATA_TTL=TTL.metadata;
