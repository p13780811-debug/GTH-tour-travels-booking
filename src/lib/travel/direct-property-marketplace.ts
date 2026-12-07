import {rentumiDemoHref} from "./rentumi-demo-handoff";
import {HOTEL_BOOKING_ORIGIN,hotelWhiteLabelUrl,normalizeHotelOccupancies,parseHotelBookingSearch,type HotelOccupancy} from "./hotel-whitelabel";
type Property={id:string;name:string;city:string;country:string;category:string;supplierId?:string;adapter:"rentumi-demo";status:"demo"};
// Reviewed properties only; never infer a checkout URL from a property name.
const properties:readonly Property[]=[
 {id:"lp655d4960",name:"Rentumi Hostel Gryfino",city:"Gryfino",country:"Poland",category:"Hostel",supplierId:"lp655d4960",adapter:"rentumi-demo",status:"demo"},
 {id:"lp242d15",name:"Rentumi Hostel Świnoujście",city:"Świnoujście",country:"Poland",category:"Hostel",supplierId:"lp242d15",adapter:"rentumi-demo",status:"demo"},
];
export function directProperties(){return properties;}
export function directProperty(id:string){return properties.find(p=>p.id===id);}
type Stay={checkin?:string;checkout?:string;adults?:number;children?:number;occupancies?:HotelOccupancy[];currency?:string};
function one(p:URLSearchParams,k:string){const v=p.getAll(k);return v.length===1?v[0]:undefined;}
function date(v:string|undefined):v is string{
 if(!v||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const ms=Date.parse(v+"T00:00:00Z");return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===v;
}
function guest(v:string|undefined){return v!==undefined&&/^(0|[1-9]\d{0,2})$/.test(v)?Number(v):undefined;}
export function directStay(p:URLSearchParams):Stay{
 const s:Stay={},a=one(p,"checkin"),b=one(p,"checkout");
 if(date(a)&&date(b)&&b>a){s.checkin=a;s.checkout=b;}
 const encoded=one(p,"occupancies");
 if(p.has("occupancies")){
  if(encoded&&encoded.length<=4096&&/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)){
   try{const rooms=normalizeHotelOccupancies(JSON.parse(atob(encoded)));
    if(rooms){s.occupancies=rooms;s.adults=rooms.reduce((n,r)=>n+r.adults,0);s.children=rooms.reduce((n,r)=>n+r.children.length,0);}
   }catch{/* invalid input omitted */}
  }
 }else{
  const adults=guest(one(p,"adults")),raw=one(p,"children"),children=!p.has("children")||raw===""?0:guest(raw);
  if(adults!==undefined&&children!==undefined&&adults+children>0){s.adults=adults;s.children=children;}
 }
 const currency=one(p,"currency");if(currency&&/^(INR|USD|EUR|GBP|AED|SGD|AUD|CAD|JPY)$/.test(currency))s.currency=currency;return s;
}
export function directStayQuery(s:Stay){
 const q=new URLSearchParams();
 if(s.checkin&&s.checkout){q.set("checkin",s.checkin);q.set("checkout",s.checkout);}
 if(s.occupancies)q.set("occupancies",btoa(JSON.stringify(s.occupancies)));
 else if(s.adults!==undefined){q.set("adults",String(s.adults));q.set("children",String(s.children??0));}
 if(s.currency)q.set("currency",s.currency);return q;
}
export function directMarketplaceHref(p=new URLSearchParams()):string{
 const q=directStayQuery(directStay(p)).toString();return "/hotels/direct"+(q?"?"+q:"");
}
export function directPropertyPageHref(id:string,p=new URLSearchParams()):string|null{
 if(!directProperty(id))return null;const q=directStayQuery(directStay(p)).toString();return "/hotels/direct/"+encodeURIComponent(id)+(q?"?"+q:"");
}
export function directPropertyBookingHref(id:string,p:URLSearchParams):string|null{
 const property=directProperty(id);if(!property)return null;
 switch(property.adapter){case "rentumi-demo":return rentumiDemoHref(id,directStay(p));}
}
export function directPropertyOtaHref(id:string,p:URLSearchParams):string|null{
 const property=directProperty(id);if(!property?.supplierId)return null;
 const s=directStay(p),q=directStayQuery(s);q.set("hotelId",property.supplierId);
 if(!s.occupancies&&s.adults&&s.adults<=20&&!s.children)q.set("occupancies",btoa(JSON.stringify([{adults:s.adults,children:[]}])));
 const valid=parseHotelBookingSearch(q);if(valid)return hotelWhiteLabelUrl(valid);
 const u=new URL("/hotels/"+encodeURIComponent(property.supplierId),HOTEL_BOOKING_ORIGIN);
 u.searchParams.set("language","en");u.searchParams.set("currency",s.currency??"INR");return u.toString();
}
