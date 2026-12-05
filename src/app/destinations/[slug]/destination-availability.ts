/** Preserve the difference between a successful negative identity lookup and
 * a failed source read. An outage must never be cached or advertised as 404.
 * Only the existing checked-in, unscoped editorial fallback is allowed. */
export class DestinationUnavailableError extends Error {
 constructor(){super("Public destination temporarily unavailable");this.name="DestinationUnavailableError";}
}
export async function readDestinationOutcome<T,E>(
 read:()=>Promise<T>,countryFilter:string,editorial:E|null,
):Promise<{kind:"source";value:T}|{kind:"editorial";value:E}>{
 try{return {kind:"source",value:await read()};}
 catch{
  if(!countryFilter&&editorial!==null)return {kind:"editorial",value:editorial};
  throw new DestinationUnavailableError();
 }
}
