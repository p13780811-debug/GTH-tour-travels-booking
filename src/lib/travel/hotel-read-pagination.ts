/** Public hotel pagination helpers; cursor is an untrusted position, not authorization.
 * The exact normalized scope and next page must match. Values are quoted for the
 * PostgREST filter grammar, never interpolated as raw syntax. */
type Cursor={scope:string;page:number;phase:"supplier"|"catalog";name:string;id:string;expires:number};
const validName=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.length<=240&&!/[\u0000-\u001f\u007f]/.test(v);
const validId=(v:unknown,phase:Cursor["phase"]):v is string=>typeof v==="string"&&(phase==="catalog"?/^(node|way|relation)\/[0-9]{1,19}$/.test(v):/^(?:[0-9]{1,19}|[a-f0-9-]{36})$/i.test(v));
export function encodeHotelCursor(scope:string,page:number,phase:Cursor["phase"],name:string,id:string):string|null{
 if(!validName(name)||!validId(id,phase)||page<2||page>100)return null;
 const encoded=encodeURIComponent(JSON.stringify({scope,page,phase,name,id,expires:Date.now()+600000}));
 return encoded.length<=2400?encoded:null;
}
export function decodeHotelCursor(raw:string,scope:string,page:number):Cursor|null{
 try{
  if(raw.length>2400)return null;
  const c=JSON.parse(decodeURIComponent(raw)) as Cursor;
  if(!c||c.scope!==scope||c.page!==page||page<2||page>100||!["supplier","catalog"].includes(c.phase)||!validName(c.name)||!validId(c.id,c.phase)||!Number.isSafeInteger(c.expires)||c.expires<Date.now()||c.expires>Date.now()+600000)return null;
  return c;
 }catch{return null;}
}
const literal=(s:string)=>'"'+s.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';
export function hotelKeysetFilter(c:Cursor,column:"id"|"source_id",ascending:boolean){
 const op=ascending?"gt":"lt",name=literal(c.name),id=literal(c.id);
 return "name."+op+"."+name+",and(name.eq."+name+","+column+"."+op+"."+id+")";
}
/** Combine independent alternatives without repeated PostgREST or keys. */
export function combineHotelOrGroups(groups:string[]):string{
 return groups.length>1?"and("+groups.map(group=>"or("+group+")").join(",")+")":groups[0]??"";
}
/** Isolate-local, success-only count cache. Bounded keys, no promises, sessions,
 * records, stale values or paid storage. Counts are a short-lived snapshot. */
export function createHotelCountCache(){
 const values=new Map<string,{count:number;until:number}>();
 return {get(key:string){const v=values.get(key);if(!v)return undefined;if(v.until<=Date.now()){values.delete(key);return undefined;}return v.count;},
 set(key:string,count:number){if(!Number.isSafeInteger(count)||count<0)return;if(values.size>=128&&!values.has(key)){const oldest=values.keys().next().value;if(oldest!==undefined)values.delete(oldest);}values.set(key,{count,until:Date.now()+60000});}};
}
