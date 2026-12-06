/** Pure flight arrival identity and distance contracts; no network or secrets. */
export type ArrivalAirport={code:string;name:string;city:string;countryCode:string;icao:string};
export type AirportPoint={lat:number;lon:number;icao:string;country:string};
// Public-domain OurAirports facility reference, reviewed 2026-12-07.
// Source for each record: https://ourairports.com/airports/<ICAO>/
// Only exact IATA + ICAO + country matches enable measured distances.
const points:Readonly<Record<string,AirportPoint>>={
 CCU:{lat:22.654012,lon:88.447650,icao:"VECC",country:"IN"},
 BOM:{lat:19.088699,lon:72.867897,icao:"VABB",country:"IN"},
 DEL:{lat:28.555630,lon:77.095190,icao:"VIDP",country:"IN"},
 GOI:{lat:15.380062,lon:73.833328,icao:"VOGO",country:"IN"},
 GOX:{lat:15.744257,lon:73.860625,icao:"VOGA",country:"IN"},
 BLR:{lat:13.197900,lon:77.706299,icao:"VOBL",country:"IN"},
 DXB:{lat:25.249790,lon:55.370992,icao:"OMDB",country:"AE"},
 SIN:{lat:1.350190,lon:103.994003,icao:"WSSS",country:"SG"},
 LHR:{lat:51.470748,lon:-0.459909,icao:"EGLL",country:"GB"},
 BKK:{lat:13.681100,lon:100.747002,icao:"VTBS",country:"TH"},
 CDG:{lat:49.008960,lon:2.554117,icao:"LFPG",country:"FR"},
 JFK:{lat:40.639447,lon:-73.779317,icao:"KJFK",country:"US"},
 HND:{lat:35.549678,lon:139.786958,icao:"RJTT",country:"JP"},
 NRT:{lat:35.768580,lon:140.388714,icao:"RJAA",country:"JP"},
};
export function airportPoint(airport:ArrivalAirport):AirportPoint|null{
 const point=Object.hasOwn(points,airport.code)?points[airport.code]:undefined;
 return point&&point.icao===airport.icao&&point.country===airport.countryCode?point:null;
}
const coord=(v:unknown,limit:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=limit;
export function arrivalDistanceKm(a:{lat:number;lon:number},lat:unknown,lon:unknown):number|null{
 if(!coord(a.lat,90)||!coord(a.lon,180)||!coord(lat,90)||!coord(lon,180))return null;
 const rad=Math.PI/180;
 const h=Math.sin((lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(lat*rad)*Math.sin((lon-a.lon)*rad/2)**2;
 return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
const normal=(value:unknown)=>typeof value==="string"?value.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en"):"";
export function exactArrivalAirport(code:unknown,airports:readonly ArrivalAirport[]):ArrivalAirport|null{
 if(typeof code!=="string"||!/^[A-Z]{3}$/.test(code))return null;
 const matches=airports.filter(a=>a.code===code&&/^[A-Z]{2}$/.test(a.countryCode)&&a.city.trim()&&a.name.trim());
 return matches.length===1?matches[0]:null;
}
export function nearbyArrivalAirports(airport:ArrivalAirport,airports:readonly ArrivalAirport[]){
 const origin=airportPoint(airport);
 if(!origin)return [];
 return airports.flatMap(other=>{
  if(other.code===airport.code||other.countryCode!==airport.countryCode)return [];
  const point=airportPoint(other);
  const km=point?arrivalDistanceKm(origin,point.lat,point.lon):null;
  return km!==null&&km<=100?[{airport:other,km}]:[];
 }).sort((a,b)=>a.km-b.km).slice(0,4);
}
export type ArrivalHotel={id:string;name:string;city:string;country:string;address:string;image:string|null;distanceKm:number|null};
export function selectArrivalHotels(raw:unknown,airport:ArrivalAirport):{nearby:ArrivalHotel[];city:ArrivalHotel[];partial:boolean}|null{
 if(!raw||typeof raw!=="object")return null;
 const response=raw as Record<string,unknown>,scope=response.scope as Record<string,unknown>|null;
 if(!scope||scope.country!==airport.countryCode||normal(scope.city)!==normal(airport.city)||scope.page!==1||response.available!==true||
  !Array.isArray(response.nearby)||!Array.isArray(response.items))return null;
 const origin=airportPoint(airport),seen=new Set<string>(),nearby:ArrivalHotel[]=[],city:ArrivalHotel[]=[];
 for(const value of [...response.nearby.slice(0,24),...response.items.slice(0,24)]){
  if(!value||typeof value!=="object")continue;
  const p=value as Record<string,unknown>;
  if(typeof p.id!=="string"||!/^[A-Za-z0-9_-]{1,100}$/.test(p.id)||seen.has(p.id)||p.country!==airport.countryCode||
   typeof p.name!=="string"||!p.name.trim()||p.name.length>160||typeof p.city!=="string"||!p.city.trim()||p.city.length>100)continue;
  const distanceKm=origin?arrivalDistanceKm(origin,p.latitude,p.longitude):null;
  if(!(distanceKm!==null&&distanceKm<=10)&&normal(p.city)!==normal(airport.city))continue;
  let image:string|null=null;
  if(typeof p.image==="string"&&p.image.length<=2048)try{
   const u=new URL(p.image);
   if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&u.hostname.includes(".")&&!/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname))image=u.href;
  }catch{}
  const item={id:p.id,name:p.name.trim(),city:p.city,country:airport.countryCode,address:typeof p.address==="string"?p.address.slice(0,240):"",image,distanceKm};
  seen.add(p.id);
  if(distanceKm!==null&&distanceKm<=10)nearby.push(item);
  else city.push(item);
 }
 const order=(a:ArrivalHotel,b:ArrivalHotel)=>(a.distanceKm??Infinity)-(b.distanceKm??Infinity);
 return {nearby:nearby.sort(order).slice(0,5),city:city.sort(order).slice(0,5),partial:response.partial===true||response.stale===true};
}
export function nextArrivalDay(date:string):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return "";
 const ms=Date.parse(date+"T00:00:00Z");
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)return "";
 return new Date(ms+86400000).toISOString().slice(0,10);
}


/** One rail, maximum four genuine source-photo profiles. Never mix an unverified
 * city fallback into the airport-distance rail or repeat a photo across cards. */
export function selectArrivalPhotoRail(data:ReturnType<typeof selectArrivalHotels>,failedPhotos:readonly string[]=[]):{kind:"nearby"|"city"|"empty";items:ArrivalHotel[]}{
 const usable=(items:ArrivalHotel[])=>{
  const seen=new Set(failedPhotos);
  return items.filter(hotel=>{
   if(!hotel.image||seen.has(hotel.image))return false;
   seen.add(hotel.image);return true;
  }).slice(0,4);
 };
 const near=usable(data?.nearby??[]);
 if(near.length)return {kind:"nearby",items:near};
 const city=usable(data?.city??[]);
 return city.length?{kind:"city",items:city}:{kind:"empty",items:[]};
}
