/** Verified city-to-metro fallbacks, not country-wide or fuzzy guesses. */
function locality(value:string):string{
 return value.normalize("NFKD").replace(/\p{M}/gu,"").trim().toLowerCase().replace(/\s+/g," ");
}
export function nearbyTravelCity(area:{country:string;city:string}):string|null{
 return area.country==="IN"&&locality(area.city)==="bhatpara"?"Kolkata":null;
}
export function sameTravelCity(a:string,b:string):boolean{
 const left=locality(a),right=locality(b);
 const alias=(city:string)=>city==="calcutta"?"kolkata":city;
 return !!left&&!!right&&alias(left)===alias(right);
}
