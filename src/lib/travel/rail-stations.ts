export type RailStation={code:string;name:string;area:string;country:"IN"};
const initialRows=[
 ["CSMT","Mumbai CSMT","Mumbai, Maharashtra"],["LTT","Lokmanya Tilak Terminus","Mumbai, Maharashtra"],
 ["MMCT","Mumbai Central","Mumbai, Maharashtra"],["BDTS","Mumbai Bandra Terminus","Mumbai, Maharashtra"],
 ["DR","Mumbai Dadar Central","Mumbai, Maharashtra"],["PNVL","Panvel","Mumbai area, Maharashtra"],
 ["MAO","Madgaon Junction","Goa"],["THVM","Thivim","Goa"],["KRMI","Karmali","Goa"],
 ["PERN","Pernem","Goa"],["CNO","Canacona","Goa"],["VEN","Verna","Goa"],
 ["PUNE","Pune Junction","Pune, Maharashtra"],
] as const;
export const railStationSeeds:readonly RailStation[]=initialRows.map(([code,name,area])=>({code,name,area,country:"IN"}));
export const railStationIndexPath="/data/rail-stations-in-v1.json";
export const railStationLabel=(station:RailStation)=>station.name+" ("+station.code+")";
export const railOptionTitle=(station:RailStation)=>station.code+" — "+(station.code==="CSMT"?"Chhatrapati Shivaji Maharaj Terminus":station.name);
export const railStationValue=(station:RailStation)=>station.country+"-"+station.code;
const normalized=(v:string)=>v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
export function readRailStationIndex(value:unknown):RailStation[]{
 if(!Array.isArray(value)||value.length>10_000)return [...railStationSeeds];
 const result=new Map(railStationSeeds.map(s=>[s.code,s] as const));
 for(const row of value){
  if(!Array.isArray(row)||row.length!==3)continue;
  const [code,name,area]=row;
  if(typeof code!=="string"||code==="CSTM"||code==="BCT"||! /^[A-Z][A-Z0-9]{1,5}$/.test(code)||
   typeof name!=="string"||name.length<2||name.length>64||!/^[\p{L}\p{M}\p{N} .’'()/&-]+$/u.test(name)||
   typeof area!=="string"||area.length>35||/[<>\p{Cc}]/u.test(area)||result.has(code))continue;
  result.set(code,{code,name,area,country:"IN"});
 }
 return [...result.values()];
}
export function lookupRailStation(value:string,rows:readonly RailStation[]=railStationSeeds):RailStation|undefined{
 const v=normalized(value).toUpperCase();
 if(!/^IN-[A-Z][A-Z0-9]{1,5}$/.test(v))return;
 // Keep legacy Mumbai Central bookmarks, without a second station in results.
 const code=v==="IN-BCT"?"MMCT":v.replace(/^IN-/,"");
 return rows.find(s=>s.code===code);
}
export function railStationSuggestions(value:string,rows:readonly RailStation[],limit=9):RailStation[]{
 const raw=normalized(value);
 const q=raw==="bct"?"mmct":raw==="margao"?"madgaon":raw==="cstm"?"csmt":raw;
 if(q.length<2||q.length>64)return [];
 const score=(s:RailStation)=>{
  const code=normalized(s.code),name=normalized(s.name),area=normalized(s.area);
  if((q==="mum"||q==="mumbai")&&["CSMT","MMCT","LTT","BDTS","DR"].includes(s.code))return 0;
  return s.code==="CSMT"&&"chhatrapati shivaji maharaj terminus".startsWith(q)?1:q==="goa"&&area==="goa"?0:code===q?1:name===q?2:name.startsWith(q)?2:code.startsWith(q)?3:area===q?4:area.startsWith(q)?5:name.includes(q)||area.includes(q)?6:99;
 };
 return rows.map(station=>({station,score:score(station)})).filter(s=>s.score<99)
  .sort((a,b)=>a.score-b.score||Number(railStationSeeds.some(s=>s.code===b.station.code))-Number(railStationSeeds.some(s=>s.code===a.station.code))||a.station.name.localeCompare(b.station.name))
  .slice(0,limit).map(s=>s.station);
}
