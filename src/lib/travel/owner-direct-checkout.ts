import {directStay} from "./direct-property-marketplace";
export type DirectCheckoutConfig={checkout_url:string;arrival_param:string|null;departure_param:string|null;guests_param:string|null};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isOwnerPropertyId(id:unknown):id is string{return typeof id==="string"&&UUID.test(id);}
function key(value:unknown):string|null|undefined{
 if(value===null||value===undefined||value==="")return null;
 if(typeof value!=="string"||!/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(value)||/redirect|return|url|token|secret|password|email|phone|name|utm|ref|affiliate|commission|session|auth|payment|callback/i.test(value))return undefined;
 return value;
}
/** Only an independently reviewed HTTPS property checkout, no arbitrary query or redirect input. */
export function validateDirectCheckout(input:Record<string,unknown>):DirectCheckoutConfig|null{
 if(typeof input.checkout_url!=="string"||input.checkout_url.length>1000)return null;
 let u:URL;try{u=new URL(input.checkout_url);}catch{return null;}
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||! /^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(u.hostname)||/\.(?:localhost|local|internal|test|invalid|example)$/i.test(u.hostname))return null;
 const arrival=key(input.arrival_param),departure=key(input.departure_param),guests=key(input.guests_param);
 if(arrival===undefined||departure===undefined||guests===undefined||Boolean(arrival)!==Boolean(departure))return null;
 const keys=[arrival,departure,guests].filter((v):v is string=>v!==null);
 if(new Set(keys.map(v=>v.toLowerCase())).size!==keys.length)return null;
 return {checkout_url:u.toString(),arrival_param:arrival,departure_param:departure,guests_param:guests};
}
export function ownerDirectBookingHref(config:DirectCheckoutConfig,params:URLSearchParams):string|null{
 const safe=validateDirectCheckout(config);if(!safe)return null;
 const stay=directStay(params),u=new URL(safe.checkout_url);
 if(safe.arrival_param&&safe.departure_param&&stay.checkin&&stay.checkout){
  u.searchParams.set(safe.arrival_param,stay.checkin);u.searchParams.set(safe.departure_param,stay.checkout);
 }
 if(safe.guests_param&&stay.adults!==undefined)u.searchParams.set(safe.guests_param,String(Math.min(20,stay.adults+(stay.children??0))));
 return u.toString();
}
