import {RequestError} from "@/lib/security/request";
import {cleanString} from "@/lib/security/validators";
import {type Entry, keys, type Desk} from "./model";

type Body=Record<string,unknown>;
export function invalid(): never { throw new RequestError("Check the supplied fields.",400); }
function field(value:unknown,max:number) {
  const s=cleanString(value,{max});
  if (!s || /[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s)) invalid();
  return s;
}
export function uuid(v:unknown) {
  return cleanString(v,{pattern:/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i}) || invalid();
}
function integer(v:unknown,min:number,max:number) {
  if(typeof v!=="number"||!Number.isInteger(v)||v<min||v>max) invalid();
  return v;
}
export function deskKey(v:unknown):Desk {
  if(!keys.includes(v as Desk)) invalid();
  return v as Desk;
}
export function parse(b:Body) {
  function only(names:string) {
    if(Object.keys(b).some(k=>k!=="action"&&!names.split(" ").includes(k))) invalid();
  }
  if(b.action==="remove"){
    only("id version"); return {action:"remove" as const,id:uuid(b.id),version:integer(b.version,1,2147483646)};
  }
  if(b.action!=="save") invalid();
  only("id version desk title place due currency amount units step notes");
  const desk=deskKey(b.desk), due=field(b.due,10);
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due) invalid();
  const currency=field(b.currency,3);
  if(!/^[A-Z]{3}$/.test(currency)||!Intl.supportedValuesOf("currency").includes(currency)||(desk==="estate"&&currency!=="INR")) invalid();
  const amount=b.amount;
  if(typeof amount!=="number"||!Number.isFinite(amount)||amount<0||amount>99999999999||!/^\d+(\.\d{1,2})?$/.test(String(amount))) invalid();
  if((b.id===undefined)!==(b.version===undefined)) invalid();
  return {action:"save" as const, previous:b.id===undefined?null:{id:uuid(b.id),version:integer(b.version,1,2147483646)},
    row:{desk,title:field(b.title,100),place:field(b.place,80),due,currency,amount,
      units:integer(b.units,1,desk==="travel"?500:1),step:integer(b.step,0,3),notes:b.notes===""?"":field(b.notes,500)}};
}

export const limit=200;
export function archive(entries:Entry[]){
  return JSON.stringify({format:"gth-desk-1",entries});
}
export function restore(text:string):Entry[]{
  if(text.length>4000000)invalid();
  const data=JSON.parse(text);
  if(data?.format!=="gth-desk-1"||!Array.isArray(data.entries)||data.entries.length>limit*keys.length)invalid();
  const ids=new Set<string>();
  const counts={estate:0,travel:0,tender:0};
  return data.entries.map((item:unknown)=>{
    if(!item||typeof item!=="object"||Array.isArray(item)||Object.hasOwn(item,"action"))invalid();
    const result=parse({...item,action:"save"});
    if(result.action!=="save"||!result.previous)invalid();
    const id=result.previous.id.toLowerCase();
    if(ids.has(id)||++counts[result.row.desk]>limit)invalid();
    ids.add(id);
    return {...result.row,id,version:result.previous.version};
  }).sort((a:Entry,b:Entry)=>a.due.localeCompare(b.due));
}
export function calendar(entry:Entry){
  const stamp=new Date().toISOString().slice(0,19).replace(/[-:]/g,"")+"Z";
  const label=entry.desk==="tender"?"Bid deadline":entry.desk==="estate"?"Property follow-up":"Quote follow-up";
  const summary="SUMMARY:"+label+" - "+entry.title.replace(/[\\;,]/g,"\\$&");
  let folded="",bytes=0;
  for(const ch of summary){
    const size=new TextEncoder().encode(ch).length;
    if(bytes+size>74){folded+="\r\n ";bytes=1}
    folded+=ch;bytes+=size;
  }
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//GTH PRO//Business//EN","BEGIN:VEVENT",
    "UID:"+entry.id+"@gthproglobal.com","SEQUENCE:"+entry.version,"DTSTAMP:"+stamp,
    "DTSTART;VALUE=DATE:"+entry.due.replaceAll("-",""),folded,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
