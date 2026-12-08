"use client";
import {HOTEL_BOOKING_ORIGIN} from "@/lib/travel/hotel-whitelabel";

export const PLACES_PATH="/v1/places/search";
export const PLACES_PROXY="/api/hotels/places-search";
export function rewriteNuiteePlacesUrl(method:string,raw:string|URL):string|URL{
 if(method.toUpperCase()!=="GET")return raw;
 try{
  const url=new URL(raw,window.location.href);
  if(url.origin!==HOTEL_BOOKING_ORIGIN||url.pathname!==PLACES_PATH||url.username||url.password||url.hash)return raw;
  return PLACES_PROXY+url.search;
 }catch{return raw;}
}
let users=0;
let restore:(()=>void)|undefined;
export function mountNuiteePlacesTransport():()=>void{
 if(users===0){
  const prototype=XMLHttpRequest.prototype;
  const original=prototype.open;
  const patched=function(this:XMLHttpRequest,method:string,url:string|URL,...rest:unknown[]){
   return Reflect.apply(original,this,[method,rewriteNuiteePlacesUrl(method,url),...rest]);
  } as typeof original;
  prototype.open=patched;
  restore=()=>{if(prototype.open===patched)prototype.open=original;};
 }
 users++;
 let active=true;
 return ()=>{if(!active)return;active=false;if(--users===0){restore?.();restore=undefined;}};
}
