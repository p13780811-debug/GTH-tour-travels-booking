/** Pure airport and hotel contracts. Only the server resolver imports the full dataset. */
export type ArrivalAirport={code:string;name:string;city:string;countryCode:string;lat:number;lon:number};
export type AirportPoint={lat:number;lon:number};
const coord=(v:unknown,limit:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=limit;
export function arrivalDistanceKm(a:{lat:number;lon:number},lat:unknown,lon:unknown):number|null{
 if(!coord(a.lat,90)||!coord(a.lon,180)||!coord(lat,90)||!coord(lon,180))return null;
 const rad=Math.PI/180;
 const h=Math.sin((lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(lat*rad)*Math.sin((lon-a.lon)*rad/2)**2;
 return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
const normal=(value:unknown)=>typeof value==="string"?value.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en"):"";

export function airportPoint(airport:ArrivalAirport):AirportPoint|null{
 return coord(airport.lat,90)&&coord(airport.lon,180)?{lat:airport.lat,lon:airport.lon}:null;
}
export function validAirportIata(code:unknown):code is string{return typeof code==="string"&&/^[A-Z]{3}$/.test(code);}
export function validAirportSearch(q:unknown):q is string{return typeof q==="string"&&q.length>=2&&q.length<=80&&/^[\p{L}\p{M}\p{N} .,'’()\-]+$/u.test(q)&&q.trim().length>=2;}
export function parseAirportIataQuery(params:URLSearchParams):string|null{
 const values=params.getAll("iata");
 return [...params.keys()].length===1&&values.length===1&&validAirportIata(values[0])?values[0]:null;
}
const searchText=(value:string)=>normal(value).normalize("NFKD").replace(/\p{M}/gu,"");
export function createWorldwideAirportResolver(rows:readonly unknown[]){
 const index=new Map<string,ArrivalAirport>();
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==6)throw Error("Invalid airport reference row");
  const [code,name,city,countryCode,lat,lon]=row;
  if(!validAirportIata(code)||typeof name!=="string"||!name.trim()||typeof city!=="string"||
     typeof countryCode!=="string"||!/^[A-Z]{2}$/.test(countryCode)||!coord(lat,90)||!coord(lon,180)||index.has(code))throw Error("Invalid or ambiguous airport reference");
  index.set(code,{code,name,city,countryCode,lat,lon});
 }
 const all=[...index.values()];
 const searchable=all.map(airport=>({airport,code:airport.code.toLowerCase(),city:searchText(airport.city),name:searchText(airport.name)}));
 const get=(code:unknown)=>validAirportIata(code)?index.get(code)??null:null;
 const nearby=(code:unknown)=>{const airport=get(code);return airport?nearbyArrivalAirports(airport,all):[];};
 const search=(q:unknown)=>{
  if(!validAirportSearch(q))return [];
  const needle=searchText(q);
  return searchable.flatMap(({airport,code,city,name})=>{
   const rank=code===needle?0:city===needle?1:code.startsWith(needle)?2:city.startsWith(needle)?3:name.startsWith(needle)?4:city.includes(needle)||name.includes(needle)?5:99;
   return rank<99?[{airport,rank}]:[];
  }).sort((a,b)=>a.rank-b.rank||a.airport.code.localeCompare(b.airport.code)).slice(0,8).map(({airport})=>({code:airport.code,name:(airport.city||airport.name).slice(0,75),countryCode:airport.countryCode,detail:airport.name.slice(0,120)}));
 };
 return {get,nearby,search,count:index.size};
}
export function nearbyArrivalAirports(airport:ArrivalAirport,airports:readonly ArrivalAirport[]){
 const origin=airportPoint(airport);
 if(!origin)return [];
 return airports.flatMap(other=>{
  if(other.code===airport.code)return [];
  const point=airportPoint(other);
  const km=point?arrivalDistanceKm(origin,point.lat,point.lon):null;
  return km!==null&&km<=150?[{airport:other,km}]:[];
 }).sort((a,b)=>a.km-b.km).slice(0,4);
}
export type ArrivalHotel={id:string;name:string;city:string;country:string;address:string;image:string|null;distanceKm:number|null};
export function selectArrivalHotels(raw:unknown,airport:ArrivalAirport):{nearby:ArrivalHotel[];city:ArrivalHotel[];partial:boolean}|null{
 if(!raw||typeof raw!=="object")return null;
 const response=raw as Record<string,unknown>,scope=response.scope as Record<string,unknown>|null;
 if(!scope||scope.country!==airport.countryCode||normal(scope.city)!==normal(airport.city)||scope.page!==1||response.available!==true||
  !Array.isArray(response.nearby)||!Array.isArray(response.items))return null;
 const origin=airportPoint(airport),seen=new Set<string>(),nearby:ArrivalHotel[]=[],city:ArrivalHotel[]=[];
 for(const value of [...response.nearby.slice(0,24),...response.items.slice(0,48)]){
  if(!value||typeof value!=="object")continue;
  const p=value as Record<string,unknown>;
  if(typeof p.id!=="string"||!/^[A-Za-z0-9_-]{1,100}$/.test(p.id)||seen.has(p.id)||p.country!==airport.countryCode||
   typeof p.name!=="string"||!p.name.trim()||p.name.length>160||typeof p.city!=="string"||!p.city.trim()||p.city.length>100)continue;
  const distanceKm=origin?arrivalDistanceKm(origin,p.latitude,p.longitude):null;
  if(!(distanceKm!==null&&distanceKm<=10)&&(!airport.city||normal(p.city)!==normal(airport.city)))continue;
  let image:string|null=null;
  if(typeof p.image==="string"&&!/(?:placeholder|no[-_]?image|default[-_]?hotel)/i.test(p.image)&&/^\/images\/[A-Za-z0-9/_-]+\.(?:jpe?g|png|webp|avif)$/i.test(p.image))image=p.image;
  else if(typeof p.image==="string"&&p.image.length<=2048&&!/(?:placeholder|no[-_]?image|default[-_]?hotel)/i.test(p.image))try{
   const u=new URL(p.image);
   if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.hostname.includes(".")&&!/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname))image=u.href;
  }catch{}
  const item={id:p.id,name:p.name.trim(),city:p.city,country:airport.countryCode,address:typeof p.address==="string"?p.address.slice(0,240):"",image,distanceKm};
  seen.add(p.id);
  if(distanceKm!==null&&distanceKm<=10)nearby.push(item);
  else city.push(item);
 }
 const order=(a:ArrivalHotel,b:ArrivalHotel)=>(a.distanceKm??Infinity)-(b.distanceKm??Infinity);
 return {nearby:nearby.sort(order).slice(0,24),city:city.sort(order).slice(0,24),partial:response.partial===true||response.stale===true};
}
export function nextArrivalDay(date:string):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return "";
 const ms=Date.parse(date+"T00:00:00Z");
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)return "";
 return new Date(ms+86400000).toISOString().slice(0,10);
}


/** Retain reserves so a failed photo can be replaced without another catalogue request. */
export const ARRIVAL_PHOTO_LIMIT = 6;
export function selectArrivalPhotoRail(
 data:ReturnType<typeof selectArrivalHotels>,
 failedPhotos:readonly string[] = [],
 catalogue:ReturnType<typeof selectArrivalHotels> = null,
):{kind:"nearby"|"city"|"empty";items:ArrivalHotel[]} {
 const failed=new Set(failedPhotos);
 const usable=(primary:ArrivalHotel[], fallback:ArrivalHotel[])=>{
  const ids=new Set<string>(), photos=new Set<string>();
  const candidates=[...primary,...fallback].filter(hotel=>{
   if(!hotel.image || failed.has(hotel.image) || ids.has(hotel.id))return false;
   ids.add(hotel.id);
   return true;
  });
  candidates.sort((a,b)=>(a.distanceKm??Infinity)-(b.distanceKm??Infinity));
  return candidates.filter(hotel=>{
   // Supplier CDNs can resize the same photograph using a different query string.
   const identity=hotel.image!.split(/[?#]/,1)[0];
   if(photos.has(identity))return false;
   photos.add(identity);
   return true;
  }).slice(0,ARRIVAL_PHOTO_LIMIT);
 };
 const near=usable(data?.nearby??[],catalogue?.nearby??[]);
 if(near.length)return {kind:"nearby",items:near};
 const city=usable(data?.city??[],catalogue?.city??[]);
 return city.length?{kind:"city",items:city}:{kind:"empty",items:[]};
}
