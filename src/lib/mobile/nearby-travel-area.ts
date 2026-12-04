/** Verified city-to-metro fallbacks, not country-wide or fuzzy guesses. */
function locality(value:string|null|undefined):string{
 return (value??"").normalize("NFKD").replace(/\p{M}/gu,"").trim().toLowerCase().replace(/\s+/g," ");
}
export function nearbyTravelCity(area:{country:string;city:string}):string|null{
 return area.country==="IN"&&locality(area.city)==="bhatpara"?"Kolkata":null;
}
export function sameTravelCity(a:string|null|undefined,b:string|null|undefined):boolean{
 const left=locality(a),right=locality(b);
 const alias=(city:string)=>city==="calcutta"?"kolkata":city;
 return !!left&&!!right&&alias(left)===alias(right);
}

/** Country-wide inventory must never be presented as the detected town. */
export function countryFallbackAllowed(input:{checked:boolean;local:number;metro:number}):boolean{
 return input.checked&&input.local===0&&input.metro===0;
}
