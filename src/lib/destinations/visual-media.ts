/** Bundled AI editorial illustrations, not verified listing or venue photos. */
export const LUXURY_VISUALS={
 hero:"/images/luxury/hero.webp",
 flights:"/images/luxury/flights.webp",
 hotels:"/images/luxury/hotels.webp",
 london:"/images/luxury/london.webp",
 melbourne:"/images/luxury/melbourne.webp",
 mumbai:"/images/luxury/mumbai.webp",
 packages:"/images/luxury/packages.webp",
 tickets:"/images/luxury/tickets.webp",
 tokyo:"/images/luxury/tokyo.webp",
 southasia:"/images/luxury/southasia.webp",
 southeastasia:"/images/luxury/southeastasia.webp",
 eastasia:"/images/luxury/eastasia.webp",
 westasia:"/images/luxury/westasia.webp",
 europe:"/images/luxury/europe.webp",
 africa:"/images/luxury/africa.webp",
 northamerica:"/images/luxury/northamerica.webp",
 latinamerica:"/images/luxury/latinamerica.webp",
 oceania:"/images/luxury/oceania.webp",
 property:"/images/luxury/property.webp",
 tenders:"/images/luxury/tenders.webp",
 transport:"/images/luxury/transport.webp"
} as const;
/** Existing repository photography is preferred to newly generated imagery.
 * The approved sports artwork is retained. These are editorial category images,
 * not evidence of a particular listing, available seat or current price. */
export const MODULE_HEROES={
 travel:{name:"Travel",image:"/maldives-bg.jpg",href:"/travel"},
 hotels:{name:"Hotels",image:"/images/mega/hotels.jpg",href:"/app/hotels"},
 flights:{name:"Flights",image:"/images/mega/flights.jpg",href:"/app/flights"},
 tours:{name:"Tours",image:"/images/mega/tours.jpg",href:"/tours"},
 packages:{name:"Packages",image:"/images/cities/dubai.jpg",href:"/app/packages"},
 tickets:{name:"Sports & events",image:LUXURY_VISUALS.tickets,href:"/app/services/tickets"},
 property:{name:"Real estate",image:"/images/real-estate.jpg",href:"/app/property"},
 tenders:{name:"Tenders",image:"/images/tender.jpg",href:"/app/tenders"},
 transport:{name:"Transport",image:"/images/mega/transfers.jpg",href:"/transfers"},
 destinations:{name:"Destinations",image:"/images/global-city.jpg",href:"/app/destinations"}
} as const;
export const MARKETPLACE_HERO_SLIDES=[MODULE_HEROES.travel,MODULE_HEROES.hotels,MODULE_HEROES.flights,MODULE_HEROES.tours,MODULE_HEROES.packages,MODULE_HEROES.tickets,MODULE_HEROES.property,MODULE_HEROES.tenders,MODULE_HEROES.transport,MODULE_HEROES.destinations] as const;
export const REGIONAL_EDITORIAL_PHOTOS={
 southasia:"/images/cities/munnar.jpg",southeastasia:"/images/cities/bali.jpg",
 eastasia:"/images/cities/seoul.jpg",westasia:"/images/cities/dubai.jpg",
 europe:"/images/cities/paris.jpg",africa:LUXURY_VISUALS.africa,
 northamerica:"/images/cities/vancouver.jpg",latinamerica:LUXURY_VISUALS.latinamerica,
 oceania:LUXURY_VISUALS.oceania
} as const;
export const GLOBAL_EDITORIAL_FALLBACK="/images/global-city.jpg";
const illustrativeRegional=new Set<string>(Object.values(REGIONAL_EDITORIAL_PHOTOS));
const media:Readonly<Record<string,string>>={
  "hotels": "/images/mega/hotels.jpg",
  "list-hotel": "/images/app/resort.webp",
  "flights": "/images/mega/flights.jpg",
  "packages": "/images/app/travel.webp",
  "tours": "/images/mega/tours.jpg",
  "activities": "/images/mega/klook.jpg",
  "attractions": "/images/editorial/attractions.svg",
  "stadiums": "/images/luxury/melbourne.webp",
  "tickets": "/images/luxury/tickets.webp",
  "transfers": "/images/mega/transfers.jpg",
  "cars": "/images/destination-cards/car-rental.svg",
  "cruises": "/images/cruises/disney-adventure.jpg",
  "insurance": "/images/mega/insurance.jpg",
  "bus": "/images/dighabus.jpg",
  "train": "/images/luxury/transport.webp",
  "transport": "/images/destination-cards/ground-connections.svg",
  "destinations": "/images/global-city.jpg",
  "guides": "/images/app/tours.webp",
  "blog": "/brand/travel-story.jpg",
  "properties": "/images/real-estate.jpg",
  "property": "/images/real-estate.jpg",
  "post-property": "/images/luxury/property.webp",
  "tenders": "/images/tender.jpg",
  "tender-assistant": "/images/editorial/tender-rfp.svg",
  "flight-aviasales": "/images/destination-cards/flight-worldwide.svg",
  "flight-12go": "/images/destination-cards/flight-connections.svg",
  "flight-nuitee": "/images/destination-cards/flight-stays.svg",
  "experience-wegotrip": "/images/destination-cards/experience-audio.svg",
  "experience-getyourguide": "/images/destination-cards/experience-guided.svg",
  "experience-klook": "/images/destination-cards/experience-city.svg",
  "stay-nuitee": "/images/destination-cards/stay-worldwide.svg",
  "stay-hopegoo": "/images/destination-cards/stay-asia.svg",
  "hub-ground": "/images/destination-cards/ground-connections.svg",
  "hub-transfer": "/images/destination-cards/airport-transfer.svg",
  "hub-venue": "/images/destination-cards/venue-guide.svg",
  "hub-property": "/images/destination-cards/property-guide.svg",
  "hub-tender": "/images/destination-cards/tender-guide.svg",
  "destination-overview": "/images/destination-cards/destination-overview.svg"
};
export function destinationServicePhoto(key:string):string{return Object.prototype.hasOwnProperty.call(media,key)?media[key]:GLOBAL_EDITORIAL_FALLBACK;}
export function isIllustrativeVisual(path:string|null|undefined):boolean{
 return !path||path===GLOBAL_EDITORIAL_FALLBACK||illustrativeRegional.has(path)||(path.startsWith("/images/luxury/")||path.startsWith("/images/regions/")||path.startsWith("/images/destination-cards/")||path.startsWith("/images/editorial/"))||path==="/images/default-city.jpg"||path==="/images/cities/default.jpg"||path==="/images/cities/hotel.jpg";
}
// Broad geographic art direction, never an assertion of exact location.
const regions:ReadonlyArray<readonly [keyof typeof REGIONAL_EDITORIAL_PHOTOS,string]>=[
 ["southasia","AF BD BT IN LK MV NP PK IO"],
 ["southeastasia","BN ID KH LA MM MY PH SG TH TL VN"],
 ["eastasia","CN HK JP KP KR MN MO TW"],
 ["westasia","AE AM AZ BH CY GE IL IQ IR JO KW KZ KG LB OM PS QA SA SY TJ TM TR UZ YE"],
 ["europe","AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK"],
 ["africa","AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW"],
 ["northamerica","BM CA GL PM US"],
 ["latinamerica","AG AI AR AW BB BL BO BQ BR BS BZ CL CO CR CU CW DM DO EC FK GD GF GP GT GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PR PY SR SV SX TC TT UY VC VE VG VI"],
 ["oceania","AS AU CC CK CX FJ FM GU HM KI MH MP NC NF NR NU NZ PF PG PN PW SB TK TO TV UM VU WF WS"]
];
const regionByCode=new Map(regions.flatMap(([key,codes])=>codes.split(" ").map(code=>[code,key] as const)));
export function regionVisual(countryCode?:string|null):string{
 // NASA public-domain satellite photographs, regional inspiration only.
 if(countryCode==="GS")return "/images/regions/gs.webp";
 if(countryCode==="TF")return "/images/regions/tf.webp";
 const key=countryCode?regionByCode.get(countryCode):undefined;
 return key?REGIONAL_EDITORIAL_PHOTOS[key]:GLOBAL_EDITORIAL_FALLBACK;
}
// Build-time asset inventory from reviewed repository files; never request a guessed local filename.
const knownDestinationImages=new Set<string>(["/images/app/bali.webp","/images/app/dubai.webp","/images/app/goa.webp","/images/app/jaipur.webp","/images/app/maldives.webp","/images/app/paris.webp","/images/app/property.webp","/images/app/resort.webp","/images/app/seoul.webp","/images/app/singapore.webp","/images/app/tenders.webp","/images/app/tokyo.webp","/images/app/tours.webp","/images/app/travel.webp","/images/cities/agra.jpg","/images/cities/ahmedabad.jpg","/images/cities/ajanta-ellora.jpg","/images/cities/alleppey.jpg","/images/cities/amritsar.jpg","/images/cities/amsterdam.jpg","/images/cities/andaman.jpg","/images/cities/athens.jpg","/images/cities/bali.jpg","/images/cities/bangkok.jpg","/images/cities/barcelona.jpg","/images/cities/beijing.jpg","/images/cities/bengaluru.jpg","/images/cities/budapest.jpg","/images/cities/cape-town.jpg","/images/cities/chennai.jpg","/images/cities/chicago.jpg","/images/cities/colombo.jpg","/images/cities/coorg.jpg","/images/cities/copenhagen.jpg","/images/cities/dalhousie.jpg","/images/cities/darjeeling.jpg","/images/cities/delhi.jpg","/images/cities/digha.jpg","/images/cities/dubai.jpg","/images/cities/dublin.jpg","/images/cities/edinburgh.jpg","/images/cities/geneva.jpg","/images/cities/goa.jpg","/images/cities/goa1.jpg","/images/cities/gulmarg.jpg","/images/cities/hampi.jpg","/images/cities/hanoi.jpg","/images/cities/helsinki.jpg","/images/cities/ho-chi-minh.jpg","/images/cities/hong-kong.jpg","/images/cities/hyderabad.jpg","/images/cities/jaipur.jpg","/images/cities/jakarta.jpg","/images/cities/jim-corbett.jpg","/images/cities/jodhpur.jpg","/images/cities/kanha.jpg","/images/cities/kanyakumari.jpg","/images/cities/kasol.jpg","/images/cities/kathmandu.jpg","/images/cities/khajuraho.jpg","/images/cities/kochi.jpg","/images/cities/kolkata.jpg","/images/cities/konark.jpg","/images/cities/kovalam.jpg","/images/cities/krakow.jpg","/images/cities/kuala-lumpur.jpg","/images/cities/ladakh.jpg","/images/cities/lakshadweep.jpg","/images/cities/las-vegas.jpg","/images/cities/lisbon.jpg","/images/cities/london.jpg","/images/cities/los-angeles.jpg","/images/cities/macau.jpg","/images/cities/madurai.jpg","/images/cities/maldives.jpg","/images/cities/manali.jpg","/images/cities/manila.jpg","/images/cities/miami.jpg","/images/cities/mumbai.jpg","/images/cities/munnar.jpg","/images/cities/mussoorie.jpg","/images/cities/mysore.jpg","/images/cities/nainital.jpg","/images/cities/new-york.jpg","/images/cities/ooty.jpg","/images/cities/orlando.jpg","/images/cities/oslo.jpg","/images/cities/paris.jpg","/images/cities/phuket.jpg","/images/cities/pondicherry.jpg","/images/cities/prague.jpg","/images/cities/pune.jpg","/images/cities/puri.jpg","/images/cities/pushkar.jpg","/images/cities/ranthambore.jpg","/images/cities/rishikesh.jpg","/images/cities/rome.jpg","/images/cities/san-francisco.jpg","/images/cities/seoul.jpg","/images/cities/shanghai.jpg","/images/cities/shimla.jpg","/images/cities/shirdi.jpg","/images/cities/singapore.jpg","/images/cities/srinagar.jpg","/images/cities/stockholm.jpg","/images/cities/taipei.jpg","/images/cities/tirupati.jpg","/images/cities/tokyo.jpg","/images/cities/toronto.jpg","/images/cities/udaipur.jpg","/images/cities/vancouver.jpg","/images/cities/varanasi.jpg","/images/cities/vienna.jpg","/images/cities/warsaw.jpg","/images/cities/zurich.jpg","/images/cruises/aqua-luna.jpg","/images/cruises/disney-adventure.jpg","/images/cruises/dubai-dhow.png","/images/cruises/genting-dream.jpg","/images/cruises/singapore-river.jpg","/images/cruises/spectrum-of-the-seas.jpg","/images/dighabus.jpg","/images/dighahotel.jpg","/images/digharesort.jpg","/images/digharoom.jpg","/images/dighatempl.jpg","/images/editorial/attractions.svg","/images/editorial/australia.svg","/images/editorial/cinema.svg","/images/editorial/comedy.svg","/images/editorial/concerts.svg","/images/editorial/festivals.svg","/images/editorial/museums.svg","/images/editorial/sports.svg","/images/editorial/tender-amendments.svg","/images/editorial/tender-eligibility.svg","/images/editorial/tender-international.svg","/images/editorial/tender-portals.svg","/images/editorial/tender-rfp.svg","/images/editorial/tender-security.svg","/images/editorial/theatre.svg","/images/editorial/theme-parks.svg","/images/global-city.jpg","/images/global-earth.jpg","/images/goa1.jpg","/images/goa2.jpg","/images/goa3.jpg","/images/goa4.jpg","/images/gth-logo.jpg","/images/gth-logo.png","/images/luxury/africa.webp","/images/luxury/eastasia.webp","/images/luxury/europe.webp","/images/luxury/flights.webp","/images/luxury/hero.webp","/images/luxury/hotels.webp","/images/luxury/latinamerica.webp","/images/luxury/london.webp","/images/luxury/melbourne.webp","/images/luxury/mumbai.webp","/images/luxury/northamerica.webp","/images/luxury/oceania.webp","/images/luxury/packages.webp","/images/luxury/property.webp","/images/luxury/southasia.webp","/images/luxury/southeastasia.webp","/images/luxury/tenders.webp","/images/luxury/tickets.webp","/images/luxury/tokyo.webp","/images/luxury/transport.webp","/images/luxury/westasia.webp","/images/mega/airhelp.jpg","/images/mega/ekta.jpg","/images/mega/flights.jpg","/images/mega/hotels.jpg","/images/mega/insurance.jpg","/images/mega/klook.jpg","/images/mega/tours.jpg","/images/mega/transfers.jpg","/images/mega/tripcom.jpg","/images/mega/tripcom.png","/images/mega/welcome.jpg","/images/paris1.jpg","/images/paris2.jpg","/images/paris3.jpg","/images/paris4.jpg","/images/real-estate.jpg","/images/regions/gs.webp","/images/regions/tf.webp","/images/tender.jpg","/images/travel.jpg"]);
export function destinationPickFallback(section:string,index:number):string{
 const kind=section.replace(/^destination-/,"");
 if(["hotels","tours","activities","attractions","stadiums"].includes(kind))return "/images/destination-cards/"+kind+"-fallback-"+(Math.max(0,Math.min(2,Math.floor(index)))+1)+".svg";
 return destinationServicePhoto(kind);
}
/** Preserve the first approved photo, and use distinct labelled illustrations for duplicates. */
export function distinctPickImage(source:string|null,seen:Set<string>):string|null{
 if(!source||source.startsWith("/")&&!knownDestinationImages.has(source))return null;
 let key=source;
 if(!source.startsWith("/")){try{const url=new URL(source);if(url.protocol!=="https:"||url.username||url.password||url.port)return null;key=url.origin+url.pathname;}catch{return null;}}
 if(seen.has(key))return null;seen.add(key);return source;
}
const flagship:Readonly<Record<string,{country:string;image:string}>>={
 "cape-town":{country:"ZA",image:LUXURY_VISUALS.africa},
 tokyo:{country:"JP",image:"/images/cities/tokyo.jpg"},london:{country:"GB",image:"/images/cities/london.jpg"},
 mumbai:{country:"IN",image:"/images/cities/mumbai.jpg"}
};
export function destinationVisual(slug:string,countryCode?:string|null,source?:string|null):string{
 const key=slug.replace(/-[a-z]{2}$/,"");
 const candidate=Object.prototype.hasOwnProperty.call(flagship,key)?flagship[key]:undefined;
 if(candidate&&candidate.country===countryCode&&(slug===key||slug===key+"-"+candidate.country.toLowerCase()))return candidate.image;
 if(source==="/images/cities/cape-town.jpg")return regionVisual(countryCode||"ZA");
 if(source&&knownDestinationImages.has(source)&&!source.startsWith("/images/luxury/")&&!source.startsWith("/images/regions/")&&source!==GLOBAL_EDITORIAL_FALLBACK&&!["/images/default-city.jpg","/images/cities/default.jpg","/images/cities/hotel.jpg"].includes(source)&&/^\/images\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/.test(source))return source;
 return regionVisual(countryCode);
}
export function venueVisual(slug:string):string{
 return slug==="melbourne-cricket-ground"?LUXURY_VISUALS.melbourne:slug==="wankhede-stadium"?LUXURY_VISUALS.mumbai:LUXURY_VISUALS.tickets;
}
