type City={id:number;slug:string;name:string;country:string};
type Identity={city:string;country:string|null;providerCityId?:number;providerCitySlug?:string};
const normalize=(s:string)=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();

/** Reviewed supplier identity, not fuzzy place resolution. Never broaden a country boundary. */
export function destinationSupplierIdentity(city:string,country:string|null):Identity{
 const scoped=country&&["united states","united states of america"].includes(normalize(country));
 if(scoped&&["new york","new york city"].includes(normalize(city)))return {
  city:"New York City",country:"United States",providerCityId:5128581,providerCitySlug:"new-york-city",
 };
 return {city,country};
}

export function matchesDestinationSupplierCity(expected:Identity,actual:City|null|undefined):boolean{
 if(!expected.country||!actual||normalize(expected.city)!==normalize(actual.name)||normalize(expected.country)!==normalize(actual.country))return false;
 return expected.providerCityId===undefined||(actual.id===expected.providerCityId&&actual.slug===expected.providerCitySlug);
}
