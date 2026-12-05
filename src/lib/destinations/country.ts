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
 if(!row||typeof row!=="object"||row.slug!==slug||country&&row.country!==country)return {status:"ambiguous"};
 return {status:"found",row:row as T};
}

/** ISO 3166-1 assigned alpha-2 regions only. CLDR English names are resolved
 * deterministically; the stored country string must still match exactly. */
const ISO2 = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const regionNames=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"});
const countryCodes=new Map<string,string>();
for(const code of ISO2){
 const name=regionNames.of(code);
 if(name)countryCodes.set(name,countryCodes.has(name)?"":code);
}
for(const [name,code] of Object.entries({"United States of America":"US","Czech Republic":"CZ","Russian Federation":"RU","Viet Nam":"VN","Republic of Korea":"KR","Democratic People's Republic of Korea":"KP","Iran (Islamic Republic of)":"IR","United Republic of Tanzania":"TZ","Bolivia (Plurinational State of)":"BO","Venezuela (Bolivarian Republic of)":"VE","Lao People's Democratic Republic":"LA","Syrian Arab Republic":"SY","Moldova (Republic of)":"MD","Türkiye":"TR","Turkey":"TR","Eswatini":"SZ","Swaziland":"SZ","Côte d'Ivoire":"CI","Cape Verde":"CV","Cabo Verde":"CV","North Macedonia":"MK","Palestine, State of":"PS","Holy See":"VA","Brunei Darussalam":"BN","Taiwan, Province of China":"TW","Hong Kong":"HK","Macao":"MO"}))countryCodes.set(name,code);
export function destinationCountrySuffix(slug:string,country:string):{slug:string;code:string}|null{
 const code=countryCodes.get(country);
 if(!code||!validatedCountry(country)||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(slug)||slug.length>137||slug.endsWith("-"+code.toLowerCase()))return null;
 return {slug:slug+"-"+code.toLowerCase(),code};
}
// Exact, country-scoped alternate names verified against the public catalogue.
function reviewedAlternate(slug:string, country:string):string|null {
 return slug==="new-york" && country==="United States" ? "new-york-city-us" : null;
}
export async function resolveDestinationRow<T extends {slug?:unknown;country?:unknown;country_code?:unknown}>(slug:string,country:string,read:(slug:string,country:string,code?:string)=>Promise<unknown>){
 const exact=uniqueDestinationRow<T>(await read(slug,country),slug,country);
 if(exact.status!=="missing"||!country)return exact;
 const fallback=destinationCountrySuffix(slug,country);
 if(!fallback)return exact;
 const candidates=[fallback.slug,reviewedAlternate(slug,country)].filter((value):value is string=>value!==null);
 for(const candidate of candidates){
  const match=uniqueDestinationRow<T>(await read(candidate,country,fallback.code),candidate,country);
  if(match.status==="found"&&match.row.country_code!==fallback.code)return {status:"ambiguous" as const};
  if(match.status!=="missing")return match;
 }
 return exact;
}

/** One bounded anonymous read for both possible slugs. Exact identity wins;
 * the suffixed row is eligible only with the exact country and ISO code.
 * Reject over-limit, unexpected or truncated results instead of guessing. */
export async function resolveDestinationRowBatched<T extends {slug?:unknown;country?:unknown;country_code?:unknown}>(slug:string,country:string,read:(slugs:readonly string[],country:string)=>Promise<unknown>){
 const fallback=destinationCountrySuffix(slug,country);
 if(!fallback)throw Error("Country suffix unavailable");
 const candidates=[slug,fallback.slug,reviewedAlternate(slug,country)].filter((value):value is string=>value!==null);
 const rows=await read(candidates,country);
 if(!Array.isArray(rows)||rows.length>=5||rows.some(row=>!row||typeof row!=="object"||row.country!==country||!candidates.includes(row.slug)))throw Error("Destination source unavailable");
 return resolveDestinationRow<T>(slug,country,async(candidate,filter,code)=>rows.filter(row=>row.slug===candidate&&row.country===filter&&(!code||row.country_code===code)));
}
