import "server-only";
import {contextualTransportHref} from "./deepLinkFactory";
import { findBookawayRoute } from "../travel/bookaway-routes";

import { cleanDate, cleanPositiveInteger } from "../security/validators";
import { isSafeProviderOutboundUrl } from "./providerRegistry";
import { trackKlookDestination } from "../travel/partner-search";
import { railPasses, transportCityCountries, type JourneyMode } from "../travel/transport-console-data";

const DAY = 86_400_000;
const MODE_PATHS = {train:"train",bus:"bus",ferry:"ferry",transfer:"taxi"} as const;
const ASIA_COUNTRIES = new Set("AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE".split(" "));
const OMIO_HOSTS = new Set(["www.omio.com","www.omio.co.uk"]);
const RAIL_EUROPE_HOSTS = new Set(["www.raileurope.com"]);
const OMIO_ROUTES: Readonly<Record<string,string>> = {
  "train:london:edinburgh":"https://www.omio.co.uk/trains/london/edinburgh",
  "train:edinburgh:london":"https://www.omio.co.uk/trains/edinburgh/london",
  "bus:paris:brussels":"https://www.omio.com/buses/paris/brussels",
  "bus:brussels:paris":"https://www.omio.com/buses/brussels/paris",
};
const RAIL_EUROPE_ROUTES: Readonly<Record<string,string>> = {
  "train:paris:london":"https://www.raileurope.com/en-us/destinations/paris-london-train",
  "train:london:paris":"https://www.raileurope.com/en-us/destinations/london-paris-train",
};

function single(params: URLSearchParams, key: string) {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] : null;
}

function place(raw: string | null) {
  if (!raw || raw.length > 80) return null;
  const value = raw.normalize("NFKC").trim().replace(/\s+/gu, " ");
  const match = value.match(/^([\p{L}\p{M}\p{N} .’'-]{2,75})(?:, ([A-Za-z]{2}))?$/u);
  if (!match || !/^[\p{L}\p{N}]/u.test(match[1])) return null;
  const name = match[1].trim();
  const slug = name.normalize("NFKD").replace(/\p{M}/gu,"").toLocaleLowerCase("en")
    .replace(/[’']/gu,"").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"");
  if (slug.length < 2) return null;
  const key = name.toLocaleLowerCase("en");
  const knownCountry = Object.hasOwn(transportCityCountries,key) ? transportCityCountries[key] : undefined;
  const country = match[2]?.toUpperCase();
  if (knownCountry && country && country !== knownCountry) return null;
  return {name,slug,country:country ?? knownCountry};
}

function parsedJourney(params: URLSearchParams, now: Date) {
  const mode = single(params,"mode");
  const from = place(single(params,"from"));
  const to = place(single(params,"to"));
  const date = cleanDate(single(params,"date"));
  const rawPeople = single(params,"people");
  const people = rawPeople && /^[1-8]$/.test(rawPeople) ? cleanPositiveInteger(rawPeople,{min:1,max:8}) : null;
  const departure = date ? Date.parse(date+"T00:00:00Z") : NaN;
  const today = Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
  if (!mode || !Object.hasOwn(MODE_PATHS,mode) || !from || !to || !date || !people ||
    from.slug===to.slug || departure<today-DAY || departure>today+399*DAY) return null;
  return {mode:mode as JourneyMode,from,to,date,people};
}

function partnerUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (raw.length>2048 || /[\\\x00-\x20]/u.test(raw) || url.protocol!=="https:" ||
      url.username || url.password || url.port || url.hash ||
      [...url.searchParams.keys()].some(key=>/^(?:redirect(?:_url|_uri)?|return_url|returnurl|target|next|dest)$/i.test(key))) return null;
    return url;
  } catch { return null; }
}

function trackedRoute(config: string | undefined, destination: string | undefined, hosts: Set<string>) {
  if (!config || !destination) return null;
  const url = partnerUrl(config);
  const target = partnerUrl(destination);
  if (!url || !target || !hosts.has(target.hostname)) return null;
  if (url.hostname==="tp.media" && url.pathname==="/r" && url.searchParams.getAll("u").length===1) {
    const original = partnerUrl(url.searchParams.get("u") ?? "");
    if (!original || !hosts.has(original.hostname) || !/^\d+$/.test(url.searchParams.get("campaign_id") ?? "") ||
      !/^\d+$/.test(url.searchParams.get("marker") ?? "")) return null;
    url.searchParams.set("u", target.href);
    return url.href;
  }
  if (url.origin===target.origin && url.pathname===target.pathname) return url.href;
  return null;
}

function trackedKlook(target: URL, env: Readonly<Record<string,string|undefined>>, subId: string) {
  const result = trackedRoute(env.GTH_KLOOK_AFFILIATE_URL,target.href,new Set(["www.klook.com"]))
    ?? trackKlookDestination(target,subId);
  return isSafeProviderOutboundUrl("klook",result) ? result : null;
}

export type FlagshipGroundHandoff = {target:string; fallback?:string};

export function resolveFlagshipGroundHandoff(
  params: URLSearchParams, env: Readonly<Record<string,string|undefined>>, now = new Date(),
): FlagshipGroundHandoff | null {
  const allowed = new Set(["mode","from","to","date","people","option","pass"]);
  if ([...params.keys()].some(key=>!allowed.has(key)||params.getAll(key).length!==1) ||
    params.toString().length>1200) return null;

  if (params.has("pass")) {
    if ([...params.keys()].length!==1) return null;
    const pass = railPasses.find(item=>item.id===single(params,"pass"));
    const target = pass && trackedKlook(new URL(pass.path,"https://www.klook.com"),env,"gth_transport_rail_pass");
    return target ? {target} : null;
  }
  const option = single(params,"option");
  if (option!==null && option!=="alternative" && option!=="bookaway") return null;
  const journey = parsedJourney(params,now);
  if (!journey) return null;
  const {mode,from,to,date,people} = journey;
  if (option === "bookaway" && findBookawayRoute(mode, from.name, to.name)) {
    return { target: "/go/transport/bookaway?" + new URLSearchParams({ mode, from: from.name, to: to.name, date, people: String(people) }) };
  }
  const asia = from.country && to.country && ASIA_COUNTRIES.has(from.country) && ASIA_COUNTRIES.has(to.country);
  if (asia && option!=="alternative") {
    const path = `/en/${MODE_PATHS[mode]}/${encodeURIComponent(from.slug)}/${encodeURIComponent(to.slug)}`;
    const primary = new URL(path,"https://transport.gthproglobal.com");
    const direct = new URL(path,"https://12go.asia");
    for (const url of [primary,direct]) {
      url.searchParams.set("date",date);
      url.searchParams.set("people",String(people));
    }
    direct.searchParams.set("z","17380992");
    // The exact branded taxi route is allowed. Its public 12go.asia fallback is not
    // in the existing provider path allowlist, so do not require that unrelated check.
    if(mode==="transfer"&&from.slug==="mumbai"&&to.slug==="pune"&&from.country==="IN"&&to.country==="IN"&&isSafeProviderOutboundUrl("12go",primary.href))return {target:primary.href};
    if (isSafeProviderOutboundUrl("12go",primary.href) && isSafeProviderOutboundUrl("12go",direct.href)) {
      return {target:primary.href,fallback:direct.href};
    }
  }
  if(option===null&&findBookawayRoute(mode,from.name,to.name))return {target:"/go/transport/bookaway?"+new URLSearchParams({mode,from:from.name,to:to.name,date,people:String(people)})};
  if (!asia && option!=="alternative") {
    const key = `${mode}:${from.slug}:${to.slug}`;
    const target = trackedRoute(env.GTH_OMIO_AFFILIATE_URL,OMIO_ROUTES[key],OMIO_HOSTS)
      ?? trackedRoute(env.GTH_RAIL_EUROPE_AFFILIATE_URL,RAIL_EUROPE_ROUTES[key],RAIL_EUROPE_HOSTS);
    if (target) return {target};
  }
  const europeRail=new Set(["GB","FR","IT","ES","DE","BE","NL","CH","AT","LU"]);
  if(option===null&&mode==="train"&&from.country&&to.country&&europeRail.has(from.country)&&europeRail.has(to.country)){
    // The regional Trip.com programme link does not accept this itinerary.
    // Keep it selected locally instead of dropping the user on a homepage.
    return {target:contextualTransportHref(new URLSearchParams({mode,from:from.name,to:to.name,date,people:String(people)}))+"&railFallback=1#journey-search"};
  }
  if(mode==="transfer"&&!asia&&option===null)return {target:"/transfers?"+new URLSearchParams({from:from.name,to:to.name,date,people:String(people),...(from.country?{fromCountry:from.country}:{}),...(to.country?{toCountry:to.country}:{})})};
  const supplier = new URL("https://www.klook.com/en-IN/search/result/");
  supplier.searchParams.set("query",`${from.name} to ${to.name} ${mode==="transfer" ? "private transfer" : mode}`);
  const target = trackedKlook(supplier,env,"gth_transport_route_search");
  return target ? {target} : null;
}
