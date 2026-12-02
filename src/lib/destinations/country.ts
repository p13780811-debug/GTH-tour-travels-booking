/**
 * A shared, source-preserving country identifier for worldwide destination URLs.
 * Accepts ISO/UN long-form names (commas, parentheses) without relaxing the
 * URL/query guard to markup, control characters or arbitrary punctuation.
 * Keep the stored spelling unchanged so Supabase equality filters remain exact.
 */
const COUNTRY=/^[\p{L}][\p{L}\p{M} .,'’‘()&-]{1,79}$/u;

export function validatedCountry(value:unknown):string {
  if(typeof value!=="string" || value.length>80)return "";
  const country=value.trim();
  return COUNTRY.test(country)?country:"";
}

// An absent legacy filter differs from an invalid or repeated query parameter.
export function parseDestinationCountry(value:unknown):string|null {
 return value===undefined?"":validatedCountry(value)||null;
}
export function uniqueDestinationRow<T extends {slug?:unknown;country?:unknown}>(rows:unknown,slug:string,country:string):{status:"found";row:T}|{status:"missing"|"ambiguous"}{
 if(!Array.isArray(rows))throw Error("Destination source unavailable");
 if(rows.length>1)return {status:"ambiguous"};
 if(!rows.length)return {status:"missing"};
 const row=rows[0];
 if(!row||typeof row!=="object"||row.slug!==slug||country&&row.country!==country)throw Error("Destination identity mismatch");
 return {status:"found",row:row as T};
}
