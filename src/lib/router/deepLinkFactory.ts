/**
 * Pure shared intent boundary for browser, Next.js and native Worker callers.
 * No network, privileged configuration, arbitrary target or guessed supplier IDs.
 * Supplier parameters must be independently documented before being added here.
 */
export const CURRENCIES = ["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"] as const;
export type LinkCurrency = typeof CURRENCIES[number];
export const LOCALES = ["en","hi","zh","ja","ko","th","ms","vi","fr","es"] as const;
export type LinkLocale = typeof LOCALES[number];
const currencyMap: Readonly<Record<string,LinkCurrency>> = {
 IN:"INR",US:"USD",GB:"GBP",AE:"AED",SG:"SGD",JP:"JPY",AU:"AUD",CA:"CAD",
 FR:"EUR",DE:"EUR",ES:"EUR",IT:"EUR",NL:"EUR",BE:"EUR",PT:"EUR",IE:"EUR",AT:"EUR",FI:"EUR",GR:"EUR",LU:"EUR",SK:"EUR",SI:"EUR",HR:"EUR",CY:"EUR",MT:"EUR",EE:"EUR",LV:"EUR",LT:"EUR",
};
const localeMap: Readonly<Record<string,LinkLocale>> = {IN:"hi",CN:"zh",HK:"zh",MO:"zh",TW:"zh",JP:"ja",KR:"ko",TH:"th",MY:"ms",VN:"vi",FR:"fr",ES:"es"};
export function cleanLinkCountry(v:unknown):string|null {
 return typeof v==="string"&&/^[A-Z]{2}$/.test(v)&&!["XX","T1"].includes(v)?v:null;
}
export function cleanLinkCurrency(v:unknown):LinkCurrency|null {
 return typeof v==="string"&&CURRENCIES.includes(v as LinkCurrency)?v as LinkCurrency:null;
}
export function cleanLinkLocale(v:unknown):LinkLocale|null {
 if(typeof v!=="string"||! /^[a-z]{2}(?:-[A-Za-z]{2})?$/.test(v))return null;
 const lang=v.split("-")[0];return LOCALES.includes(lang as LinkLocale)?lang as LinkLocale:null;
}
type Preference = {currency?:unknown;locale?:unknown};
export function resolveLinkPreferences(input:{
 selected?:Preference;saved?:Preference;visitorCountry?:unknown;visitorLocale?:unknown;destinationCountry?:unknown;
 supportedCurrencies?:readonly LinkCurrency[];supportedLocales?:readonly LinkLocale[];
}={}):{currency:LinkCurrency;locale:LinkLocale}{
 const visitor=cleanLinkCountry(input.visitorCountry),destination=cleanLinkCountry(input.destinationCountry);
 const supported=input.supportedCurrencies?.filter(x=>CURRENCIES.includes(x))??CURRENCIES;
 const languages=input.supportedLocales?.filter(x=>LOCALES.includes(x))??LOCALES;
 const candidates=[cleanLinkCurrency(input.selected?.currency),cleanLinkCurrency(input.saved?.currency),visitor?currencyMap[visitor]:null,destination?currencyMap[destination]:null,"USD" as const];
 const locales=[cleanLinkLocale(input.selected?.locale),cleanLinkLocale(input.saved?.locale),cleanLinkLocale(input.visitorLocale),visitor?localeMap[visitor]:null,destination?localeMap[destination]:null,"en" as const];
 return {currency:candidates.find((x):x is LinkCurrency=>!!x&&supported.includes(x))??supported[0]??"USD",
 locale:locales.find((x):x is LinkLocale=>!!x&&languages.includes(x))??languages[0]??"en"};
}
export function cleanLinkPlace(v:unknown,max=100):string|null {
 if(typeof v!=="string"||v.length>max*3||/[\u0000-\u001f\u007f<>\\]/u.test(v))return null;
 const text=v.normalize("NFKC").trim().replace(/\s+/gu," ");
 return text.length>=2&&text.length<=max&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,'’‘()&–—-]*$/u.test(text)?text:null;
}
export function linkDate(v:unknown):number {
 if(typeof v!=="string"||! /^\d{4}-\d{2}-\d{2}$/.test(v))return NaN;
 const n=Date.parse(v+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n:NaN;
}
const DAY=86400000;
export function cardStay(now=new Date()):{checkin:string;checkout:string;adults:string;rooms:string}{
 const day=(offset:number)=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
 return {checkin:day(7),checkout:day(9),adults:"2",rooms:"1"};
}
export function contextualHotelHref(input:{city:unknown;name?:unknown;country?:unknown;checkin?:unknown;checkout?:unknown;adults?:unknown;rooms?:unknown;children?:readonly number[];currency?:unknown;locale?:unknown},now=new Date()):string|null{
 const city=cleanLinkPlace(input.city),country=cleanLinkCountry(input.country),name=cleanLinkPlace(input.name,140);
 if(input.name!=null&&!name||input.currency!=null&&!cleanLinkCurrency(input.currency)||input.locale!=null&&!cleanLinkLocale(input.locale))return null;
 const children=input.children??[];
 if(!Array.isArray(children)||children.length>8||children.some(age=>!Number.isInteger(age)||age<0||age>17))return null;
 if(!city||(input.country!==undefined&&input.country!==null&&!country))return null;
 const defaults=cardStay(now),start=input.checkin??defaults.checkin,end=input.checkout??defaults.checkout;
 if((input.checkin==null)!==(input.checkout==null))return null;
 const a=linkDate(start),b=linkDate(end),today=linkDate(defaults.checkin)-7*DAY;
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<today||a>today+730*DAY||b-a<DAY||b-a>90*DAY)return null;
 const adults=String(input.adults??defaults.adults),rooms=String(input.rooms??defaults.rooms);
 if(!/^(?:[1-9]|1[0-9]|20)$/.test(adults)||! /^[1-8]$/.test(rooms)||Number(adults)<Number(rooms))return null;
 const prefs=resolveLinkPreferences({selected:{currency:input.currency,locale:input.locale},destinationCountry:country});
 return "/hotels?"+new URLSearchParams({view:"booking",city,...(name?{name}:{}),...(country?{country}:{}),checkin:String(start),checkout:String(end),adults,rooms,...(children.length?{children:children.join(",")}:{}),currency:prefs.currency,locale:prefs.locale});
}
export function contextualTourHref(input:{city:unknown;title?:unknown;productId?:unknown;date?:unknown;people?:unknown;currency?:unknown;locale?:unknown},now=new Date()):string|null{
 const city=cleanLinkPlace(input.city),title=cleanLinkPlace(input.title,140);
 if(!city)return null;
 const date=input.date??new Date(now.getTime()+3*DAY).toISOString().slice(0,10),people=String(input.people??2);
 if(!Number.isFinite(linkDate(date))||linkDate(date)<linkDate(now.toISOString().slice(0,10))||linkDate(date)>now.getTime()+365*DAY||! /^[1-8]$/.test(people))return null;
 const rawId=typeof input.productId==="number"&&Number.isSafeInteger(input.productId)&&input.productId>0?String(input.productId):input.productId;
 const id=typeof rawId==="string"&&/^(?:[0-9]{1,20}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(rawId)?rawId:null;
 const prefs=resolveLinkPreferences({selected:{currency:input.currency,locale:input.locale}});
 return (id?"/tours/"+encodeURIComponent(id):"/tours")+"?"+new URLSearchParams({city,...(title?{q:title}:{}),...(id?{productId:id}:{}),date:String(date),people,currency:prefs.currency,locale:prefs.locale});
}
const modes=["train","bus","ferry","flight"] as const;
type GroundMode=typeof modes[number];
function slug(v:string){return v.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/['’‘]/gu,"").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"");}
export function transportDeepLink(params:URLSearchParams,now=new Date()):{target:string;fallback:string;context:"partial"}|null{
 const allowed=new Set(["mode","from","to","date","people","currency","locale"]);
 if(params.toString().length>1200||[...params.keys()].some(k=>!allowed.has(k)||params.getAll(k).length!==1))return null;
 const mode=params.get("mode") as GroundMode,from=cleanLinkPlace(params.get("from"),80),to=cleanLinkPlace(params.get("to"),80);
 const date=params.get("date"),people=params.get("people"),departure=linkDate(date),today=linkDate(now.toISOString().slice(0,10));
 if(!modes.includes(mode)||!from||!to||!date||!people||! /^[1-8]$/.test(people)||!Number.isFinite(departure)||departure<today||departure>today+399*DAY)return null;
 const a=slug(from),b=slug(to);if(a.length<2||b.length<2||a===b)return null;
 const path="/en/"+(mode==="flight"?"flights":mode)+"/"+encodeURIComponent(a)+"/"+encodeURIComponent(b);
 const target=new URL(path,"https://transport.gthproglobal.com"),fallback=new URL(path,"https://12go.asia");
 for(const url of [target,fallback]){url.searchParams.set("date",date);url.searchParams.set("people",people);}
 // Existing approved public publisher identifier. No private token.
 fallback.searchParams.set("z","17380992");
 // Existing date/people fields are best-effort; currency/locale NOT verified for this URL.
 return {target:target.href,fallback:fallback.href,context:"partial"};
}
export function contextualTransportHref(params:URLSearchParams):string {
 const out=new URLSearchParams();for(const key of ["mode","from","to","date","people","currency","locale"]){
  if(params.getAll(key).length!==1)continue;const value=params.get(key)!;
  if(key==="from"||key==="to"){const clean=cleanLinkPlace(value,80);if(clean)out.set(key,clean);}
  else if(key==="mode"&&modes.includes(value as GroundMode)||key==="date"&&Number.isFinite(linkDate(value))||key==="people"&&/^[1-8]$/.test(value)||key==="currency"&&cleanLinkCurrency(value)||key==="locale"&&cleanLinkLocale(value))out.set(key,value);
 }
 return "/transport"+(out.size?"?"+out:"");
}
export function officialReraHref(value:unknown):string|null{
 if(typeof value!=="string"||value.length>2048||/[\u0000-\u0020\\]/u.test(value))return null;
 try{const u=new URL(value);if(u.origin!=="https://maharera.maharashtra.gov.in"||u.username||u.password||u.hash||[...u.searchParams.keys()].some(k=>/^(redirect|redirect_url|return_url|next|target|url)$/i.test(k)))return null;return u.href;}catch{return null;}
}

/** Only non-identifying, explicitly selected UI preferences are stored.
 * Duplicate or malformed cookie values are ignored. No session or auth semantics. */
export const PREFERENCE_COOKIES={currency:"gth-travel-currency",locale:"gth-travel-locale"} as const;
export function readSavedLinkPreferences(cookieHeader: string|null):Preference {
 if(!cookieHeader||cookieHeader.length>16384)return {};
 const parts=cookieHeader.split(";").map(v=>v.trim());
 const one=(name:string)=>{const found=parts.filter(p=>p.startsWith(name+"="));return found.length===1?found[0].slice(name.length+1):null;};
 return {currency:cleanLinkCurrency(one(PREFERENCE_COOKIES.currency)),locale:cleanLinkLocale(one(PREFERENCE_COOKIES.locale))};
}
export function selectedPreferenceCookies(selected:Preference):string[]{
 const pairs=[[PREFERENCE_COOKIES.currency,cleanLinkCurrency(selected.currency)],[PREFERENCE_COOKIES.locale,cleanLinkLocale(selected.locale)]];
 return pairs.filter(([,value])=>value!==null).map(([key,value])=>key+"="+value+"; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax");
}
/** Nuitee docs: generic language/currency apply to all white-label routes.
 * Restrict the language to the documented list, not arbitrary UI languages. */
export function nuiteeLinkLocale(locale:unknown):string {
 const value=typeof locale==="string"?locale:"";
 return ["en","fr","ru","it","nl","es","tr","de","ar","pt","el","ro"].includes(value)?value:"en";
}

/** Shared transport redirect decision. Both framework and Worker use exactly
 * the same bounded probe, allowlisted URLs and no-store response policy. */
export async function resolveTransportRedirect(requestUrl:string,fetcher:typeof fetch=fetch):Promise<string>{
 const url=new URL(requestUrl),params=url.searchParams;
 const journey=transportDeepLink(params);
 // Unsupported preference parameters must not be silently dropped.
 if(!journey||params.has("currency")||params.has("locale"))return new URL(contextualTransportHref(params),url).href;
 let ready=false;
 try{
  const response=await fetcher("https://transport.gthproglobal.com/",{method:"GET",cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(3000),headers:{Accept:"text/html"}});
  ready=response.status>=200&&response.status<400;
  await response.body?.cancel();
 }catch{ready=false;}
 return ready?journey.target:journey.fallback;
}

/** First-party route for an explicit ground search. No supplier homepage
 * fallback, arbitrary URL, or undocumented supplier parameter. */
export function contextualGroundBookingHref(input:{mode:unknown;from:unknown;to:unknown;date:unknown;people:unknown},now=new Date()):string|null{
 const from=cleanLinkPlace(input.from,80),to=cleanLinkPlace(input.to,80);
 const mode=input.mode,people=String(input.people),date=input.date;
 if((mode!=="train"&&mode!=="bus"&&mode!=="ferry"&&mode!=="transfer")||!from||!to||from.toLowerCase()===to.toLowerCase()||! /^[1-8]$/.test(people)||typeof date!=="string"||!Number.isFinite(linkDate(date))||linkDate(date)<linkDate(now.toISOString().slice(0,10))||linkDate(date)>now.getTime()+399*DAY)return null;
 return "/go/transport/reserve?"+new URLSearchParams({mode,from,to,date,people});
}
/** Provider program banners are discovery, not a date-specific booking.
 * Exact owner-approved campaign links remain unchanged when no city was
 * chosen. Once a city is selected, an unsupported provider must retain it
 * in our first-party filtered discovery rather than send a generic landing. */
const experiencePrograms={
 wegotrip:{href:"https://wegotrip.tpo.lv/ZQjE9yR2",category:"audio-tour"},
 klook:{href:"https://klook.tpo.lv/IKb6eSUe",category:"outdoor"},
 gocity:{href:"https://gocity.tpo.lv/NdfDWRGS",category:"city-pass"},
 kkday:{href:"https://kkday.tpo.lv/ytfvDLam",category:"day-trip"},
 tiqets:{href:"https://www.tiqets.com/",category:"attraction-ticket"},
} as const;
export type ExperienceProgram=keyof typeof experiencePrograms;
export function experienceProgramHref(program:ExperienceProgram,city:unknown,currency:unknown,base:"/tours"|"/activities"="/activities"): {href:string;external:boolean}{
 if(!Object.hasOwn(experiencePrograms,program))return {href:base,external:false};
 const selected=cleanLinkPlace(city,80),money=cleanLinkCurrency(currency);
 if(city!==""&&city!=null&&!selected)return {href:base,external:false};
 if(!selected)return {href:experiencePrograms[program].href,external:true};
 const category=experiencePrograms[program].category;
 return {href:base+"?"+new URLSearchParams({city:selected,category,...(money?{currency:money}:{})})+"#discover",external:false};
}
