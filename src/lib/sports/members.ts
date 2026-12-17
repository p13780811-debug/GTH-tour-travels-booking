import "server-only";
import type {PublicMatch} from "./hub";

export function entitled(metadata:unknown,slug:string,now=Date.now()){
  if(!metadata||typeof metadata!=="object"||!Object.hasOwn(metadata,"sports_research_passes"))return false;
  const passes=(metadata as Record<string,unknown>).sports_research_passes;
  if(!passes||typeof passes!=="object"||Array.isArray(passes)||!Object.hasOwn(passes,slug))return false;
  const until=(passes as Record<string,unknown>)[slug];
  return typeof until==="number"&&Number.isSafeInteger(until)&&until<=253402300799&&until>Math.floor(now/1000);
}

export function freeChannel(handle=process.env.GTH_SPORTS_TELEGRAM_CHANNEL){
  return handle && /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(handle) && !/bot$/i.test(handle)
    ? "https://t.me/"+handle : null;
}

// Only a reviewed, fixture-specific edition can enable a pass. Never serialize the
// edition into the public page or send it to the browser before authorization.
export function researchEdition(match:PublicMatch,raw=process.env.GTH_SPORTS_RESEARCH_JSON){
  if(!raw||raw.length>32000||match.group==="other"||match.status!=="upcoming")return null;
  try{
    const editions=JSON.parse(raw);
    if(!editions||Array.isArray(editions)||!Object.hasOwn(editions,match.predictionSlug))return null;
    const item=editions[match.predictionSlug];
    if(item?.reviewed!==true||item.start!==match.start||!Array.isArray(item.notes)||!item.notes.length||item.notes.length>8)return null;
    const notes:string[]=item.notes;
    if(!notes.every(n=>typeof n==="string"&&n.trim().length>=20&&n.length<=1200&&!/[<>\p{Cc}]|https?:|\b(?:odds|bookie|betting|wager|tips|win[- ]rate)\b/iu.test(n)))return null;
    if(typeof item.source!=="string"||item.source.length>500)return null;
    const source=new URL(item.source);
    if(source.protocol!=="https:"||source.username||source.password||source.port||source.search||source.hash||
      !/^(www\.)?(icc-cricket\.com|iplt20\.com|premierleague\.com|uefa\.com|atptour\.com|wtatennis\.com|wimbledon\.com)$/.test(source.hostname))return null;
    return {notes,source:source.href};
  }catch{return null;}
}
