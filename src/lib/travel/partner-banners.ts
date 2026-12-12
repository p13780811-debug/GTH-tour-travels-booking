import {cleanLinkPlace,cleanLinkCountry} from "@/lib/router/deepLinkFactory";
import {experienceRegion} from "./destination-visual-policy.mjs";
export type VisualOffer={title:string;description:string;href:string;category:string};
export function visualPartnerHref(provider:"klook"|"guide",city:string,country:string,title?:string){
 return "/api/travel/visual-partner?"+new URLSearchParams({provider,city,country,...(title?{title}:{})});
}
export function destinationBanners(city:string,country:string,code:string):VisualOffer[]{
 if(!cleanLinkPlace(city,80)||!cleanLinkPlace(country,100)||!cleanLinkCountry(code))return [];
 const local=experienceRegion(code)==="asia"?"klook":"guide";
 return [
 {title:"Make more of "+city,description:"Explore local experiences, tickets and things to do.",category:"Experiences",href:visualPartnerHref(local,city,country)},
 {title:"See the city differently",description:"Discover guided visits and memorable sightseeing options.",category:"Sightseeing",href:visualPartnerHref(local==="klook"?"guide":"klook",city,country)}
 ];
}
