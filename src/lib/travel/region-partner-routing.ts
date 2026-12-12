import "server-only";
import {resolveWorldwideAirport} from "../flights/worldwide-airports.server";
import {cleanLinkPlace} from "../router/deepLinkFactory";

/** Ranking only. Existing adapters still own exact product/route contracts.
 * Never call this with visitor-provided candidates. Only a server adapter may
 * supply candidates after checking the selected destination and entitlement.
 * No supplier requests, attribution rewriting, or generated affiliate IDs. */
export type PartnerNetwork="direct"|"travelpayouts"|"network"|"unverified";
export type Region="india"|"asia"|"europe"|"north-america"|"global";
export type PartnerVertical="ground"|"tours"|"passes"|"events"|"hotels"|"cars"|"scooters"|"transfers"|"esim"|"luggage"|"claims"|"flights";
type Program={network:PartnerNetwork;hosts:readonly string[];evidence:"existing"|"conditional"|"missing"|"owner-supplied";entry?:string;approvedHref?:string};
const program=(network:PartnerNetwork,evidence:Program["evidence"],hosts:readonly string[],entry?:string,approvedHref?:string):Program=>({network,evidence,hosts,entry,approvedHref});
export const REGION_PARTNER_PROGRAMS={
 nuitee:program("direct","existing",["hotel.gthproglobal.com","hotels.gthproglobal.com"],"/hotels"),
 "12go":program("direct","existing",["transport.gthproglobal.com","12go.asia"],"/go/transport"),
 bookaway:program("direct","conditional",["www.bookaway.com","bookaway.com"],"/go/transport/bookaway"),
 getyourguide:program("direct","existing",["www.getyourguide.com","getyourguide.com"],"/tours"),
 trip:program("direct","existing",["www.trip.com","uk.trip.com","trip.com"],"/hotels"),
 p1travel:program("direct","missing",["www.p1travel.com","p1travel.com"]),
 seatgeek:program("direct","missing",["seatgeek.com","www.seatgeek.com"]),
 impact:program("network","conditional",["impact.com","www.impact.com"]),
 ticketnetwork:program("network","conditional",["www.ticketnetwork.com","ticketnetwork.com"]),
 hopegoo:program("network","conditional",["www.hopegoo.com","hopegoo.com","www.jdoqocy.com","jdoqocy.com"]),
 omio:program("network","conditional",["www.omio.com","www.omio.co.uk"]),
 raileurope:program("network","conditional",["www.raileurope.com"]),
 booking_com:program("unverified","conditional",["www.booking.com","booking.com"]),
 viator:program("unverified","conditional",["www.viator.com","viator.com"]),
 expedia:program("unverified","conditional",["www.expedia.com","expedia.com"]),
 rentumi:program("direct","conditional",["gryfino.rentumi.pl","swinoujscie.rentumi.pl"]),
 aviasales:program("travelpayouts","existing",["aviasales.tpo.lv","www.aviasales.com"],"/flights"),
 kiwi:program("travelpayouts","existing",["kiwi.tpo.lv","www.kiwi.com","kiwi.com"],"/transport/book/kiwi"),
 wegotrip:program("travelpayouts","existing",["wegotrip.tpo.lv","wegotrip.com","www.wegotrip.com"]),
 klook:program("travelpayouts","existing",["klook.tpo.lv","www.klook.com","tp.media"]),
 kkday:program("travelpayouts","existing",["kkday.tpo.lv","www.kkday.com"]),
 gocity:program("travelpayouts","existing",["gocity.tpo.lv","gocity.com","www.gocity.com"]),
 kiwitaxi:program("travelpayouts","existing",["kiwitaxi.tpo.lv","kiwitaxi.com","www.kiwitaxi.com"],"/transport/book/kiwitaxi"),
 welcome:program("travelpayouts","existing",["tpo.lv","welcomepickups.com","www.welcomepickups.com"]),
 intui:program("travelpayouts","existing",["intui.tpo.lv","www.intui.travel","intui.travel"],"/transport/book/intui"),
 gettransfer:program("travelpayouts","existing",["gettransfer.tpo.lv","gettransfer.com","www.gettransfer.com"]),
 autoeurope:program("travelpayouts","owner-supplied",["autoeurope.tpo.lv","www.autoeurope.com","www.autoeurope.eu","www.autoeurope.co.uk"],undefined,"https://autoeurope.tpo.lv/2hEC8e6X"),
 qeeq:program("travelpayouts","existing",["qeeq.tpo.lv","www.qeeq.com","qeeq.com"],"/transport/book/qeeq"),
 economybookings:program("travelpayouts","missing",["economybookings.tpo.lv","www.economybookings.com","economybookings.com"]),
 localrent:program("travelpayouts","existing",["localrent.tpo.lv","localrent.com","www.localrent.com"],"/transport/book/localrent"),
 bikesbooking:program("travelpayouts","missing",["bikesbooking.tpo.lv","bikesbooking.com","www.bikesbooking.com"]),
 gigsky:program("travelpayouts","missing",["gigsky.tpo.lv","www.gigsky.com","gigsky.com"]),
 airalo:program("travelpayouts","owner-supplied",["airalo.tpo.lv","www.airalo.com","airalo.com"],undefined,"https://airalo.tpo.lv/WVsRyntc"),
 saily:program("travelpayouts","missing",["saily.tpo.lv","saily.com","www.saily.com"]),
 drimsim:program("travelpayouts","missing",["drimsim.tpo.lv","drimsim.com","www.drimsim.com"]),
 yesim:program("travelpayouts","existing",["yesim.tpo.lv","yesim.app"]),
 radical:program("travelpayouts","existing",["radicalstorage.tpo.lv","radicalstorage.com","www.radicalstorage.com"]),
 airhelp:program("travelpayouts","existing",["airhelp.tpo.lv","www.airhelp.com"]),
 compensair:program("travelpayouts","existing",["compensair.tpo.lv","www.compensair.com"]),
 tiqets:program("unverified","conditional",["www.tiqets.com"],"/tours"),
 hotellook:program("travelpayouts","conditional",["hotellook.com","www.hotellook.com"]),
 discovercars:program("unverified","conditional",["www.discovercars.com"]),
 rentalcars:program("unverified","conditional",["www.rentalcars.com"]),
 prioritypass:program("unverified","conditional",["www.prioritypass.com"]),
 parkvia:program("unverified","conditional",["www.parkvia.com"])
} as const satisfies Readonly<Record<string,Program>>;
export type RegionPartnerId=keyof typeof REGION_PARTNER_PROGRAMS;
export type PartnerCandidate=Readonly<{id:RegionPartnerId;href:string;country:string;city:string;vertical:PartnerVertical;coverageVerified:true;attributionVerified:true}>;
export type PartnerRoutingRequest=Readonly<{vertical:unknown;country:unknown;city:unknown;iata?:unknown;originCountry?:unknown;leisureScooterHub?:unknown}>;
const countryCodes=new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" "));
const europe=new Set("AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SJ SK SM UA VA".split(" "));
const asia=new Set("AF AM AZ BD BH BN BT CN GE HK ID IL IQ IR JP JO KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PK PS QA SA SG SY TH TJ TL TM TR TW AE UZ VN YE PH".split(" "));
const northAmerica=new Set(["US","CA","MX"]);
const metros:Readonly<Record<string,readonly [string,string]>>=Object.freeze({LON:["GB","London"],TYO:["JP","Tokyo"],NYC:["US","New York"]});
const verticals=new Set<PartnerVertical>(["ground","tours","passes","events","hotels","cars","scooters","transfers","esim","luggage","claims","flights"]);
function country(value:unknown):string|null{return typeof value==="string"&&countryCodes.has(value)?value:null;}
function norm(city:string){return city.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");}
export function destinationRegion(code:string):Region{
 return code==="IN"?"india":europe.has(code)?"europe":asia.has(code)?"asia":northAmerica.has(code)?"north-america":"global";
}
function order(v:PartnerVertical,region:Region,leisure:boolean):readonly RegionPartnerId[]{
 const east=region==="india"||region==="asia";
 switch(v){
  case "ground":return east?["12go","bookaway"]:["bookaway","12go","omio","raileurope"];
  case "tours":return east?["klook","kkday","getyourguide","viator"]:["getyourguide","wegotrip","gocity","viator"];
  case "passes":return east?["klook","kkday","getyourguide"]:["gocity","getyourguide","wegotrip"];
  case "events":return region==="north-america"?["ticketnetwork"]:[];
  case "hotels":return ["nuitee","trip"];
  case "cars":return region==="europe"?["autoeurope","localrent","qeeq"]:["qeeq","economybookings","localrent"];
  case "scooters":return leisure?["bikesbooking","localrent"]:[];
  case "transfers":return east?["kiwitaxi","intui","welcome","gettransfer"]:["kiwitaxi","welcome","intui","gettransfer"];
  case "esim":return ["gigsky","airalo","saily","drimsim","yesim"];
  case "luggage":return ["radical"];
  case "claims":return ["airhelp","compensair"];
  case "flights":return ["aviasales","kiwi","trip"];
 }
}
/** Exact adapter-provided URLs are returned unchanged, never reserialized or
 * wrapped in another network's tracking link. Internal routes are limited to
 * the reviewed booking entries; the caller is responsible for route validity. */
export function preservePartnerHref(id:RegionPartnerId,href:unknown):string|null{
 if(!Object.hasOwn(REGION_PARTNER_PROGRAMS,id)||typeof href!=="string"||href.length>2048||/[\u0000-\u0020\\]/u.test(href))return null;
 // Concierge only for P1. SeatGeek has no verified Impact adapter.
 // Neither can be activated by candidate-supplied verification flags.
 if(id==="p1travel"||id==="seatgeek")return null;
 const p:Program=REGION_PARTNER_PROGRAMS[id];
 if(href.startsWith("/")){
  if(!p.entry||href.startsWith("//")||/%(?:00|2f|5c)/i.test(href.split("?")[0]))return null;
  try{const u=new URL(href,"https://www.gthproglobal.com");return u.origin==="https://www.gthproglobal.com"&&u.pathname===p.entry&&!u.hash&&![...u.searchParams.keys()].some(k=>/^(url|redirect|redirect_url|next|target|return_url)$/i.test(k))?href:null;}catch{return null;}
 }
 try{
  const u=new URL(href);
  if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||!p.hosts.includes(u.hostname))return null;
  if([...u.searchParams.keys()].some(k=>/^(redirect|redirect_url|redirect_uri|next|target|return_url|url)$/i.test(k)))return null;
  if(p.approvedHref&&u.hostname.endsWith(".tpo.lv")&&href!==p.approvedHref)return null;
  if(u.hostname==="tpo.lv"&&(id!=="welcome"||u.pathname!=="/GFuzmgYk"||u.search))return null;
  if(u.hostname==="tp.media"){
   if(id!=="klook"||u.pathname!=="/r"||u.searchParams.getAll("u").length!==1)return null;
   const inner=new URL(u.searchParams.get("u")??"");
   if(inner.protocol!=="https:"||inner.hostname!=="www.klook.com"||inner.port||inner.username||inner.password||inner.hash||[...inner.searchParams.keys()].some(k=>/^(redirect|url|next|target|return_url|u)$/i.test(k)))return null;
  }else if(u.searchParams.has("u"))return null;
  // Never accept an untracked direct external affiliate as a tracked candidate.
  if(id==="trip"&&(!u.searchParams.get("Allianceid")||!u.searchParams.get("SID")))return null;
  if(id==="getyourguide"&&!u.searchParams.get("partner_id"))return null;
  if(id==="bookaway"&&(!u.searchParams.get("aff_id")||!u.searchParams.get("offer_id")))return null;
  return href;
 }catch{return null;}
}
export async function resolveRegionPartners(input:PartnerRoutingRequest,candidates:readonly PartnerCandidate[]){
 if(!input||!Array.isArray(candidates)||candidates.length>80||typeof input.vertical!=="string"||!verticals.has(input.vertical as PartnerVertical))return [];
 const vertical=input.vertical as PartnerVertical,code=country(input.country),city=cleanLinkPlace(input.city,80);
 if(!code||!city||input.originCountry!==undefined&&!country(input.originCountry))return [];
 if(input.iata!==undefined){
  if(typeof input.iata!=="string"||!/^[A-Z]{3}$/.test(input.iata))return [];
  const metro=Object.hasOwn(metros,input.iata)?metros[input.iata]:undefined;
  try{const airport=metro?null:await resolveWorldwideAirport(input.iata);const identity=metro??(airport?[airport.countryCode,airport.city]:null);
   if(!identity||identity[0]!==code||norm(identity[1])!==norm(city))return [];
  }catch{return [];}
 }
 if(vertical==="esim"&&(!input.originCountry||input.originCountry===code))return [];
 const result:{id:RegionPartnerId;network:PartnerNetwork;href:string}[]=[];
 for(const id of order(vertical,destinationRegion(code),input.leisureScooterHub===true)){
  const candidate=candidates.find(c=>c&&c.id===id&&c.country===code&&typeof c.city==="string"&&norm(c.city)===norm(city)&&c.vertical===vertical&&c.coverageVerified===true&&c.attributionVerified===true);
  if(!candidate)continue;
  const href=preservePartnerHref(id,candidate.href);if(!href)continue;
  result.push({id,network:REGION_PARTNER_PROGRAMS[id].network,href});
  if(result.length===2)break;
 }
 return result;
}
