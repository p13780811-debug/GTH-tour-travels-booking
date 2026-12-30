export type RegistryFilters={q:string;district:string;developer:string;year:string;sort:"name"|"registered_newest"|"completion_earliest";page:number};
export const REGISTRY_PAGE_SIZE=35,REGISTRY_COMPARE_KEY="gth-registry-compare-v1";
export function parseRegistryFilters(raw:Record<string,unknown>):{ok:true;filters:RegistryFilters}|{ok:false;error:string}{
 try{
  const text=(key:string)=>{const v=raw[key];if(v===undefined||v==="")return "";if(typeof v!=="string")throw Error();const clean=v.normalize("NFKC").trim().replace(/\s+/gu," ");if(clean.length>70||!/^[\p{L}\p{M}\p{N} .&'’-]*$/u.test(clean))throw Error();return clean;};
  const q=text("q"),district=text("district"),developer=text("developer"),year=raw.year??"",sort=raw.sort||"name",page=raw.page||"1";
  if(typeof year!=="string"||(year&&!/^(?:19\d{2}|20\d{2}|2100)$/.test(year))||typeof sort!=="string"||!["name","registered_newest","completion_earliest"].includes(sort)||typeof page!=="string"||!/^[1-9]\d{0,3}$/.test(page)||Number(page)>1000)throw Error();
  return {ok:true,filters:{q,district,developer,year,sort:sort as RegistryFilters["sort"],page:Number(page)}};
 }catch{return {ok:false,error:"Use a valid project search, district, developer, recorded year and results page."};}
}
export function registryHref(f:RegistryFilters,page=f.page){const p=new URLSearchParams();for(const key of ["q","district","developer","year"] as const)if(f[key])p.set(key,f[key]);if(f.sort!=="name")p.set("sort",f.sort);if(page>1)p.set("page",String(page));return "/real-estate/registry"+(p.size?"?"+p:"");}
export function normalizeRegistrySelection(v:unknown):string[]{return Array.isArray(v)?[...new Set(v.filter((s):s is string=>typeof s==="string"&&s.length<=160&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)))].slice(0,3):[];}
export function registryCompareSlugs(v:unknown):string[]|null{if(typeof v!=="string"||v.length>482)return null;const slugs=v.split(",");return slugs.length>=2&&slugs.length<=3&&new Set(slugs).size===slugs.length&&normalizeRegistrySelection(slugs).length===slugs.length?slugs:null;}

// Keep this grammar in parity with the offline CSV importer. These are project IDs,
// not agent numbers. Leading/trailing whitespace is handled in parsed search input.
const MAHARERA_ID = /^P(?:[0-9]{11}|[RMCP][0-9]{13})$/;
export function validMahaReraId(value: unknown): value is string {
 return typeof value==="string"&&MAHARERA_ID.test(value)&&value===value.trim();
}

const raigadAliases = ["Raigad","Raigarh"] as const;
export function registryDistrictAliases(value: string): readonly string[] {
 return /^raiga(?:d|rh)$/i.test(value)?raigadAliases:[];
}

export const REGISTRY_LOCALITY_CHIPS=["Mumbai","Thane","Dombivli","Palava","Panvel","Navi Mumbai"] as const;
type PlaceField="title"|"district"|"taluka"|"city"|"location"|"pin_code";
type PlaceAtom=readonly [PlaceField,"eq"|"ilike",string];
type PlaceRule=PlaceAtom|{and: readonly PlaceRule[]}|{or: readonly PlaceRule[]};
const exact=(field:PlaceField,...values:readonly string[]):PlaceRule=>({or:values.map(value=>[field,"ilike",value] as const)});
const postal=(...values:readonly string[]):PlaceRule=>({or:values.map(value=>["pin_code","eq",value] as const)});
const titled=(...names:readonly string[]):PlaceRule=>({or:names.map(value=>["title","ilike","%"+value+"%"] as const)});
const located=(...names:readonly string[]):PlaceRule=>({or:[exact("location",...names),exact("city",...names)]});
const thane=exact("district","Thane"), raigad=exact("district",...raigadAliases);
const dombivliPins=postal("421201","421202","421203","421204");
const panvel=exact("taluka","Panvel");
const naviNorth=["Navi Mumbai","Airoli","Ghansoli","Kopar Khairane","Koparkhairane","Vashi","Sanpada","Nerul","CBD Belapur"] as const;
const naviSouth=["Navi Mumbai","New Panvel","Kharghar","Kamothe","Kalamboli","Ulwe","Dronagiri","Pushpak"] as const;
const localityRules = new Map<string,PlaceRule>([
 ["thane",thane],
 ["dombivli",{and:[thane,{or:[{and:[exact("taluka","Kalyan"),dombivliPins]},located("Dombivli","Dombivali","Dombivli East","Dombivli West")]}]}],
 // A PIN identifies a postal belt, not a township. Require explicit project
 // identity or a recorded Palava locality; never label all of Kalyan as Palava.
 ["palava",{and:[thane,exact("taluka","Kalyan"),dombivliPins,{or:[located("Palava","Palava City"),titled("Palava","Casa Bella","Casa Rio")]}]}],
 ["panvel",{and:[raigad,{or:[panvel,located("Panvel","New Panvel")]}]}],
 // CIDCO nodes across both districts. Exclude shared Panvel H.O. 410206
 // from PIN-only matches: the snapshot requires independent locality evidence.
 ["navi mumbai",{or:[
  {and:[thane,{or:[located(...naviNorth),{and:[exact("taluka","Thane","CTSO Thane"),postal("400701","400703","400705","400706","400708","400709","400710")]}]}]},
  {and:[raigad,{or:[located(...naviSouth),{and:[panvel,{or:[postal("410209","410210","410218"),titled("New Panvel","Kharghar","Kamothe","Kalamboli","Ulwe","Dronagiri","Pushpak")]}]}]}]},
 ]}],
]);
function isAtom(rule:PlaceRule): rule is PlaceAtom {return Array.isArray(rule);}
function encodeRule(rule:PlaceRule):string {
 if(isAtom(rule))return rule.join(".");
 const op="and" in rule?"and":"or";
 const child="and" in rule?rule.and:rule.or;
 return op+"("+child.map(encodeRule).join(",")+")";
}
export function registryLocalityMatch(query:string,row:Partial<Record<PlaceField,string|null>>):boolean {
 const rule=localityRules.get(query.toLowerCase());if(!rule)return false;
 function match(node:PlaceRule):boolean {
  if(isAtom(node)){
   const [field,operator,pattern]=node;
   const value=row[field]?.toLowerCase();if(value==null)return false;
   return operator==="ilike"&&pattern.startsWith("%")&&pattern.endsWith("%")
    ?value.includes(pattern.slice(1,-1).toLowerCase()):value===pattern.toLowerCase();
  }
  return "and" in node?node.and.every(match):node.or.some(match);
 }
 return match(rule);
}

// Only call with parseRegistryFilters output; output is a single PostgREST
// expression to avoid changing the AND relationship with directory filters.
export function registryProjectSearch(q: string): {exactId:string|null; or:string} {
 if(!q)return {exactId:null,or:""};
 const upper=q.toUpperCase();
 if(validMahaReraId(upper))return {exactId:upper,or:""};
 const rule=localityRules.get(q.toLowerCase());
 if(rule)return {exactId:null,or:encodeRule(rule)};
 const districts=registryDistrictAliases(q);
 const options=[`title.ilike.%${q}%`,`rera_id.ilike.%${q}%`,`city.ilike.%${q}%`,
  ...(districts.length?districts.map(d=>`district.ilike.${d}`):[`district.ilike.%${q}%`])];
 return {exactId:null,or:options.join(",")};
}

// Only fields in the curated locality rules enter SQL. Values stay bound.
export function registryLocalitySql(query:string,args:string[]):string|null{
 const rule=localityRules.get(query.toLowerCase())
 function visit(node:PlaceRule):string{
  if(isAtom(node)){
   args.push(node[2])
   return node[0]+(node[1]==="eq"?" = ?":" LIKE ?")
  }
  return "(" + ("and" in node ? node.and.map(visit).join(" AND ") : node.or.map(visit).join(" OR ")) + ")"
 }
 return rule?visit(rule):null
}
