import type {MissionContext} from "./mission-context";
import type {MissionDates} from "./mission-planning";
export const MISSION_DRAFT_KEY="gth.app.mission.v1";
export type MissionDraft={version:1;country:string;city:string;purpose:MissionContext["purpose"];dates:MissionDates;destination:string;at:number};
/** One explicit traveller draft on this device, never source prices, account
 * identity, supplier inventory, precise location, access tokens or payment data. */
export function parseMissionDraft(raw:string|null,goal:MissionContext,now=Date.now()):MissionDraft|null{
 if(!raw||raw.length>1600)return null;
 try{
  const x=JSON.parse(raw),d=x?.dates;
  if(x.version!==1||x.country!==goal.country||x.city!==goal.city||x.purpose!==goal.purpose||!Number.isSafeInteger(x.at)||x.at>now+300000||x.at<now-30*86400000||!d)return null;
  if(typeof d.origin!=="string"||d.origin&&!/^[A-Z]{3}$/.test(d.origin)||typeof x.destination!=="string"||x.destination&&!/^[A-Z]{3}$/.test(x.destination)||typeof d.adults!=="string"||typeof d.rooms!=="string"||!/^([1-4])$/.test(d.adults)||!/^([1-4])$/.test(d.rooms))return null;
  const day=(value:unknown)=>typeof value==="string"&&(value===""||/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value);
  if(!day(d.start)||!day(d.end))return null;
  const today=new Date(now).toISOString().slice(0,10);
  if(d.start&&d.start<today||d.end&&d.end<today)return null;
  return {version:1,country:goal.country,city:goal.city,purpose:goal.purpose,dates:{origin:d.origin,start:d.start,end:d.end,adults:d.adults,rooms:d.rooms},destination:x.destination,at:x.at};
 }catch{return null;}
}
export function saveMissionDraft(goal:MissionContext,dates:MissionDates,destination:string){
 if(typeof window==="undefined")return;
 const value:MissionDraft={version:1,country:goal.country,city:goal.city,purpose:goal.purpose,dates,destination,at:Date.now()};
 try{if(parseMissionDraft(JSON.stringify(value),goal))localStorage.setItem(MISSION_DRAFT_KEY,JSON.stringify(value));}catch{}
}
