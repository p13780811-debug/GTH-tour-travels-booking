// Public, deterministic contracts. No provider credentials or network access.
export const LEAGUES = {
  cricket_ipl: {group:"cricket",label:"IPL",scores:false},
  cricket_international_t20: {group:"cricket",label:"International T20",scores:false},
  cricket_odi: {group:"cricket",label:"International ODI",scores:false},
  cricket_test_match: {group:"cricket",label:"Test cricket",scores:false},
  soccer_epl: {group:"football",label:"Premier League",scores:true},
  soccer_uefa_champs_league: {group:"football",label:"Champions League",scores:true},
  tennis_atp_aus_open_singles: {group:"tennis",label:"ATP Australian Open",scores:false},
  tennis_wta_aus_open_singles: {group:"tennis",label:"WTA Australian Open",scores:false},
  tennis_atp_french_open: {group:"tennis",label:"ATP French Open",scores:false},
  tennis_wta_french_open: {group:"tennis",label:"WTA French Open",scores:false},
  tennis_atp_wimbledon: {group:"tennis",label:"ATP Wimbledon",scores:false},
  tennis_wta_wimbledon: {group:"tennis",label:"WTA Wimbledon",scores:false},
  tennis_atp_us_open: {group:"tennis",label:"ATP US Open",scores:true},
  tennis_wta_us_open: {group:"tennis",label:"WTA US Open",scores:true},
  tennis_atp_canadian_open: {group:"tennis",label:"ATP Canadian Open",scores:true},
  tennis_wta_canadian_open: {group:"tennis",label:"WTA Canadian Open",scores:true},
} as const;
export type League = keyof typeof LEAGUES;
export const LEAGUE_KEYS = Object.keys(LEAGUES) as League[];
export type Feed = "odds" | "scores";
export const SPORTS=["cricket","football","tennis"] as const;
export type Sport=typeof SPORTS[number];
export type Group="all"|Sport;
export function isSport(v:unknown):v is Sport{return typeof v==="string"&&SPORTS.some(s=>s===v);}
export type Filter = "upcoming" | "live" | "results";
export type HubQuery = {sport:Group|League;filter:Filter;search:string;id:string};
export const DEFAULT_QUERY:HubQuery={sport:"all",filter:"upcoming",search:"",id:""};
export const TTL={odds:1800,scores:600,metadata:3600,stale:86400,read:300} as const;
export const MAX_ROWS=24;
export function isLeague(v:unknown):v is League {
  return typeof v==="string" && Object.hasOwn(LEAGUES,v);
}
export function validFeed(league:League,feed:unknown):feed is Feed {
  return isLeague(league) && (feed==="odds" || (feed==="scores" && LEAGUES[league].scores));
}
export function parseQuery(p:URLSearchParams):HubQuery|null {
  if(p.toString().length>500 || [...p.keys()].some(k=>!["sport","filter","search","id"].includes(k)||p.getAll(k).length!==1))return null;
  const sport=p.get("sport")??"all", filter=p.get("filter")??"upcoming", raw=p.get("search")??"", id=p.get("id")??"";
  if(!["all","cricket","football","tennis"].includes(sport)&&!isLeague(sport))return null;
  if(filter!=="upcoming"&&filter!=="live"&&filter!=="results")return null;
  const search=raw.normalize("NFKC").trim();
  if(raw.length>80||search.length>80||! /^[\p{L}\p{M}\p{N} .&'’()-]*$/u.test(raw)||! /^[\p{L}\p{M}\p{N} .&'’()-]*$/u.test(search))return null;
  if(id&&!/^(?:[a-f0-9]{32}|reviewed-[a-z0-9-]{3,90})$/.test(id))return null;
  return {sport:sport as HubQuery["sport"],filter,search,id};
}
export type Insight={books:number;outcomes:{name:string;decimal:number;probability:number}[]};
export type Match={
  id:string;league:League|null;group:Exclude<Group,"all">|"other";label:string;title:string;
  home:string;away:string;start:string;dateOnly:boolean;status:"upcoming"|"live"|"results"|"unknown";
  source:"provider"|"reviewed";updatedAt:number;scoreUpdatedAt:number|null;oddsUpdatedAt:number|null;
  scores:{name:string;score:string}[];insight:Insight|null;venueSlug:string|null;sourceUrl:string|null;
};
export type Snapshot={league:League;feed:Feed;fetchedAt:number;matches:Match[]};
export function record(value:unknown):Record<string,unknown>|null{
  return value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null;
}
function name(value:unknown):string|null{
  if(typeof value!=="string")return null;
  const v=value.normalize("NFC").trim();
  return v.length>=1&&v.length<=100&&!/[\p{Cc}\p{Cf}<>]/u.test(v)?v:null;
}
function instant(v:unknown):string|null{
  if(typeof v!=="string"||! /^\d{4}-\d{2}-\d{2}T/.test(v))return null;
  const n=Date.parse(v);
  return Number.isFinite(n)?new Date(n).toISOString():null;
}
// Normalize each complete bookmaker's implied probabilities BEFORE averaging.
// Never mix two-way and three-way markets or count duplicate books.
export function consensus(raw:unknown,home:string,away:string,draw:boolean):Insight|null{
  if(!Array.isArray(raw)||home===away)return null;
  const names=draw?[home,away,"Draw"]:[home,away];
  const totals=names.map(()=>({decimal:0,probability:0}));
  const seen=new Set<string>();
  for(const entry of raw.slice(0,80)){
    const b=record(entry);
    if(!b||typeof b.key!=="string"||seen.has(b.key)||!Array.isArray(b.markets))continue;
    const market=b.markets.map(record).find(m=>m?.key==="h2h");
    if(!market||!Array.isArray(market.outcomes)||market.outcomes.length!==names.length)continue;
    const outcomes=market.outcomes.map(record);
    const prices=names.map(n=>{
      const matches=outcomes.filter(o=>o?.name===n);
      const p=matches.length===1?matches[0]?.price:null;
      return typeof p==="number"&&Number.isFinite(p)&&p>1&&p<=1000?p:null;
    });
    if(prices.some(p=>p===null))continue;
    const valid=prices as number[],sum=valid.reduce((a,p)=>a+1/p,0);
    valid.forEach((p,i)=>{totals[i].decimal+=p;totals[i].probability+=(1/p)/sum;});
    seen.add(b.key);
  }
  if(!seen.size)return null;
  return {books:seen.size,outcomes:names.map((n,i)=>({name:n,decimal:totals[i].decimal/seen.size,probability:totals[i].probability/seen.size}))};
}
export function normalizeFeed(raw:unknown,league:League,feed:Feed,now:number):Snapshot{
  if(!validFeed(league,feed)||!Array.isArray(raw))throw new Error("Invalid provider payload");
  const matches:Match[]=[];
  const seen=new Set<string>();
  for(const item of raw.slice(0,250)){
    const r=record(item);
    if(!r||r.sport_key!==league||typeof r.id!=="string"||! /^[a-f0-9]{32}$/.test(r.id)||seen.has(r.id))continue;
    const home=name(r.home_team),away=name(r.away_team),start=instant(r.commence_time);
    if(!home||!away||home===away||!start)continue;
    const scores=feed==="scores"&&Array.isArray(r.scores)?r.scores.slice(0,4).flatMap(s=>{
      const v=record(s);
      return v&&(v.name===home||v.name===away)&&typeof v.score==="string"&&/^\d{1,4}$/.test(v.score)?[{name:v.name as string,score:v.score}]:[];
    }):[];
    const validScores=scores.length===2&&new Set(scores.map(s=>s.name)).size===2?scores:[];
    const updated=instant(r.last_update),scoreTime=updated?Date.parse(updated):null;
    const recent=scoreTime!==null&&scoreTime<=now+60000&&now-scoreTime<=TTL.scores*1000;
    const status:Match["status"]=feed==="scores"&&r.completed===true&&Date.parse(start)<=now?"results":
      Date.parse(start)>now?"upcoming":feed==="scores"&&r.completed===false&&validScores.length===2&&recent?"live":"unknown";
    matches.push({id:r.id,league,group:LEAGUES[league].group,label:LEAGUES[league].label,title:home+" vs "+away,
      home,away,start,dateOnly:false,status,source:"provider",updatedAt:now,
      scoreUpdatedAt:feed==="scores"?scoreTime:null,oddsUpdatedAt:feed==="odds"?now:null,
      scores:validScores,insight:feed==="odds"?consensus(r.bookmakers,home,away,league.startsWith("soccer_")||league==="cricket_test_match"):null,
      venueSlug:null,sourceUrl:null});
    seen.add(r.id);
  }
  matches.sort((a,b)=>feed==="scores"?Number(b.status==="live")-Number(a.status==="live")||Number(b.status==="results")-Number(a.status==="results")||Math.abs(Date.parse(a.start)-now)-Math.abs(Date.parse(b.start)-now):Date.parse(a.start)-Date.parse(b.start));
  return {league,feed,fetchedAt:now,matches:matches.slice(0,MAX_ROWS)};
}
export function combine(snapshots:Snapshot[],now:number):Match[]{
  const map=new Map<string,Match>();
  for(const snapshot of [...snapshots].sort((a,b)=>Number(a.feed==="scores")-Number(b.feed==="scores"))){
    if(snapshot.fetchedAt>now+60000||now-snapshot.fetchedAt>TTL.stale*1000)continue;
    for(const original of snapshot.matches){
      const m={...original};
      if(m.status==="upcoming"&&Date.parse(m.start)<=now)m.status="unknown";
      if(m.status==="live"&&(m.scoreUpdatedAt===null||now-m.scoreUpdatedAt>TTL.scores*1000||now-snapshot.fetchedAt>TTL.scores*1000)){
        m.status="unknown";m.scores=[];
      }
      if(m.status==="results"&&Date.parse(m.start)>now)m.status="unknown";
      const key=m.league+":"+m.id,old=map.get(key);
      if(old&&(old.home!==m.home||old.away!==m.away||old.start!==m.start))continue;
      map.set(key,old?{...m,insight:old.insight,oddsUpdatedAt:old.oddsUpdatedAt,updatedAt:Math.max(old.updatedAt,m.updatedAt)}:m);
    }
  }
  return [...map.values()];
}
export function matchingMatches(matches:Match[],q:HubQuery):Match[]{
  const terms=q.search.toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  return matches.filter(m=>(q.sport==="all"||m.group===q.sport||m.league===q.sport)&&m.status===q.filter&&(!q.id||q.id===m.id)&&
    terms.every(t=>(m.title+" "+m.label+" "+m.group+" "+(m.venueSlug??"")).toLocaleLowerCase("en").includes(t)))
    .sort((a,b)=>q.filter==="results"?b.start.localeCompare(a.start):a.start.localeCompare(b.start));
}
export const PAGE_SIZE=60;
export function selectMatches(matches:Match[],q:HubQuery):Match[]{return matchingMatches(matches,q).slice(0,PAGE_SIZE);}
export function predictionSlug(m:Pick<Match,"id"|"league"|"source">):string{
  return m.source==="reviewed"?m.id:"match-"+m.league+"-"+m.id;
}
export function validPredictionSlug(slug:unknown):slug is string{
  if(typeof slug!=="string"||slug.length>120)return false;
  if(/^reviewed-[a-z0-9-]+-\d{4}-\d{2}-\d{2}$/.test(slug))return true;
  const found=/^match-([a-z0-9_]+)-([a-f0-9]{32})$/.exec(slug);
  return !!found&&isLeague(found[1]);
}
// Web page pagination is separate from the fixed API query contract.
export function parseMarketplaceQuery(raw:Record<string,string|string[]|undefined>,scope?:Sport):{query:HubQuery;page:number;invalid:boolean}{
  const params=new URLSearchParams();
  let invalid=false;
  for(const [key,value] of Object.entries(raw)){
    if(key==="page")continue;
    if(Array.isArray(value)){invalid=true;continue;}
    if(typeof value==="string")params.append(key,value);
  }
  const number=raw.page;
  const page=number===undefined?1:typeof number==="string"&&/^(?:[1-9]|1[0-9]|20)$/.test(number)?Number(number):null;
  if(scope&&!params.has("sport"))params.set("sport",scope);
  const query=invalid?null:parseQuery(params);
  const valid=!!query&&page!==null&&(!scope||query.sport===scope||(isLeague(query.sport)&&LEAGUES[query.sport].group===scope));
  return {query:valid?query!:{...DEFAULT_QUERY,sport:scope??"all"},page:valid?page!:1,invalid:!valid};
}
export function providerCost(feed:Feed){return feed==="scores"?2:1;}
export function canSpend(remaining:unknown,cost:number):boolean{
  return (cost===1||cost===2)&&typeof remaining==="number"&&Number.isSafeInteger(remaining)&&remaining>=25+cost;
}
export type RefreshResult="updated"|"disabled"|"blocked"|"unavailable";
export async function guardedRefresh<T>(enabled:boolean,claim:()=>Promise<boolean>,load:()=>Promise<T>,save:(v:T)=>Promise<void>,trip:()=>Promise<void>):Promise<RefreshResult>{
  if(!enabled)return "disabled";
  try{if(!await claim())return "blocked";}catch{return "blocked";}
  try{const value=await load();await save(value);return "updated";}
  catch{try{await trip();}catch{/* Reservation remains charged even if circuit storage fails. */}return "unavailable";}
}
