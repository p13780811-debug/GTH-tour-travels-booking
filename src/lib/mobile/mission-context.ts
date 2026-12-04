import {localVenue,type AppArea} from "./app-area";
/** The current city/country drives each mission. No fixed MCG, Dubai or origin. */
export type MissionPurpose="stay"|"matchday"|"business";
export type MissionContext={title:string;city:string;country:string;airport:string;venue:string;purpose:MissionPurpose};
export function missionContext(area:AppArea,purpose:MissionPurpose):MissionContext|null{
 if(!area.country||!area.city)return null;
 return {title:(purpose==="matchday"?"Matchday":purpose==="business"?"Business visit":"City plan")+" · "+area.city,city:area.city,country:area.country,airport:"",venue:purpose==="matchday"?localVenue(area)?.slug||"":"",purpose};
}

/** Currency-specific search ceilings, not an FX conversion or a price quote. */
export const EXPERIENCE_BUDGETS:Readonly<Record<string,readonly number[]>>={INR:[1500,5000,15000],USD:[25,75,200],EUR:[25,75,200],GBP:[20,60,150],AED:[100,300,700],SGD:[35,100,250],AUD:[40,120,300],CAD:[35,100,250],JPY:[3000,10000,25000]};
