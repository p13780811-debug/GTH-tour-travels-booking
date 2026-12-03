import {validResearchEntry} from "./research-board";
/** One bounded, device-only continuation. Never persist fares, bids, payment
 * tokens, people, precise coordinates, arbitrary URLs or a full browsing log. */
export const APP_CONTINUE_KEY="gth.app.continue.v1";
export const APP_CONTINUE_EVENT="gth-app-continue-change";
export type AppContinuation={version:1;href:string;title:string;at:number};
const clean=(value:string)=>value.normalize("NFKC").replace(/[\u0000-\u001f\u007f]/g,"").replace(/[^\p{L}\p{M}\p{N} .,'’()-]/gu,"").trim().slice(0,70);
const titles:Record<string,string>={hotels:"Hotel search",flights:"Flight search",property:"Property research",tenders:"Tender search",destinations:"Destination guides",explore:"Global discovery",packages:"Trip planner"};
export function continuationForNavigation(path:string,query:string,now=Date.now()):AppContinuation|null{
 if(path.length>220||query.length>1200)return null;
 if(path==="/app"){
  const source=new URLSearchParams(query),purpose=source.get("mission"),country=source.get("country"),city=clean(source.get("city")||"");
  if(!country||!/^[A-Z]{2}$/.test(country)||!city||["country","city"].some(key=>source.getAll(key).length!==1))return null;
  if(!purpose){
   const maxPrice=source.get("maxPrice"),currency=source.get("currency");
   if(!maxPrice||!/^\d{1,8}(?:\.\d{1,2})?$/.test(maxPrice)||!currency||!/^[A-Z]{3}$/.test(currency)||["maxPrice","currency"].some(key=>source.getAll(key).length!==1))return null;
   return {version:1,href:"/app?"+new URLSearchParams({country,city,maxPrice,currency}),title:"Experience budget · "+city+" · "+currency+" "+maxPrice,at:now};
  }
  if(!["stay","matchday","business"].includes(purpose)||source.getAll("mission").length!==1)return null;
  return {version:1,href:"/app?"+new URLSearchParams({country,city,mission:purpose}),title:(purpose==="matchday"?"Matchday plan":purpose==="business"?"Business plan":"City plan")+" · "+city,at:now};
 }
 const section=/^\/app\/(hotels|flights|property|tenders|destinations|explore|packages)$/.exec(path)?.[1];
 const detail=/^\/app\/(destinations|property|hotels|tenders)\/([a-z0-9][a-z0-9:-]{1,127})$/i.exec(path);
 const service=/^\/app\/services\/(stadiums|tickets|activities|tours|transfers)$/.exec(path)?.[1];
 if(!section&&!detail&&!service)return null;
 if(detail){const kinds:Record<string,string>={destinations:"destination",hotels:"hotel",property:"property",tenders:"tender"};if(!validResearchEntry({kind:kinds[detail[1]],href:path,title:"Continue",subtitle:"",addedAt:0})||["workspace","saved","compare","settings","prepare"].includes(detail[2]))return null;}
 const source=new URLSearchParams(query),params=new URLSearchParams();
 const allowed=section==="tenders"?["q","country","category","closing"]:section==="hotels"||section==="packages"?["city","country"]:section==="property"?["q","city","category"]:section==="flights"?["destinationCity"]:service==="stadiums"||service==="tickets"?["venue","q"]:["q","country","category"];
 for(const key of allowed){
  if(source.getAll(key).length!==1)continue;
  const value=clean(source.get(key)||"");
  if(!value||key==="country"&&!/^[A-Z]{2}$/.test(value)||key==="closing"&&!/^(7|30)$/.test(value)||key==="venue"&&!/^[a-z]+(?:-[a-z]+)*$/.test(value))continue;
  params.set(key,value);
 }
 const context=params.get("city")||params.get("destinationCity")||params.get("q")||params.get("venue")?.replaceAll("-"," ")||params.get("country");
 const label=section?titles[section]:detail?({destinations:"Destination guide",hotels:"Hotel record",property:"Property record",tenders:"Tender notice"})[detail[1]]:service==="stadiums"||service==="tickets"?"Matchday planning":service==="transfers"?"Airport transfers":"Experiences";
 const suffix=params.toString();
 return {version:1,href:path+(suffix?"?"+suffix:""),title:context?`${label||"Discovery"} · ${context}`:label||"Discovery",at:now};
}
export function parseContinuation(raw:string|null,now=Date.now()):AppContinuation|null{
 if(!raw||raw.length>2048)return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==1||typeof value.href!=="string"||!Number.isSafeInteger(value.at)||value.at<now-30*86400000||value.at>now+300000||!(value.href.startsWith("/app/")||value.href.startsWith("/app?"))||value.href.includes("#"))return null;
  const [path,query=""]=value.href.split("?",2),entry=continuationForNavigation(path,query,value.at);
  return entry&&entry.href===value.href?entry:null;
 }catch{return null;}
}
export function rememberContinuation(path:string,query:string){
 if(typeof window==="undefined")return;
 const entry=continuationForNavigation(path,query);if(!entry)return;
 try{localStorage.setItem(APP_CONTINUE_KEY,JSON.stringify(entry));window.dispatchEvent(new Event(APP_CONTINUE_EVENT));}catch{}
}
