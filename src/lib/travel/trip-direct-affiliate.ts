/** Owner-supplied public publisher attribution, NOT API credentials.
 * Fixed reviewed supplier destinations only. Never forward visitor URLs.
 * Campaign URLs are preserved byte-for-byte and do not claim a current discount.
 */
const links={
 home:"https://www.trip.com/",
 hotels:"https://www.trip.com/hotels/",
 flights:"https://www.trip.com/flights/",
 trains:"https://www.trip.com/trains/",
 experiences:"https://www.trip.com/things-to-do/",
} as const;
export type TripProduct=keyof typeof links;
export function tripDirectHref(product:TripProduct):string|null{
 if(!Object.hasOwn(links,product))return null;
 const url=new URL(links[product]);
 url.searchParams.set("Allianceid","11527727");
 url.searchParams.set("SID","337245420");
 url.searchParams.set("trip_sub1","");
 url.searchParams.set("trip_sub3",product==="flights"?"D21684518":"D21684595");
 return url.href;
}
// Supplier-published city/region landing paths, matched by country and slug.
// These are hotel discovery pages, not a verified date-prefilled search or fare.
const destinationHotelPaths:Readonly<Record<string,string>>=Object.freeze({
 "IN:gwalior":"/hotels/gwalior-hotels-list-60089/",
 "IN:andaman-and-nicobar-islands":"/hotels/province/in-andaman-and-nicobar-islands.html",
 "IN:goa":"/hotels/province/in-goa.html",
 "IN:mumbai":"/hotels/mumbai-hotels-list-724/",
 "NL:rotterdam":"/hotels/rotterdam-hotels-list-718/",
 "NZ:auckland":"/hotels/auckland-hotels-list-678/",
 "IN:kolkata":"/hotels/kolkata-hotels-list-756/",
 "US:new-york":"/hotels/new-york-hotels-list-633/",
 "US:los-angeles":"/hotels/los-angeles-hotels-list-347/",
 "GB:london":"/hotels/london-hotels-list-338/",
 "JP:tokyo":"/hotels/tokyo-hotels-list-228/",
 "AE:dubai":"/hotels/dubai-hotels-list-220/",
 "AE:abu-dhabi":"/hotels/abu-dhabi-hotels-list-766/",
 "AU:melbourne":"/hotels/melbourne-hotels-list-358/",
 "AU:sydney":"/hotels/sydney-hotels-list-501/",
 "ES:barcelona":"/hotels/barcelona-hotels-list-40795/",
 "FR:paris":"/hotels/paris-hotels-list-192/",
 "GB:rotherham":"/hotels/rotherham-hotels-list-61146/",
 "GE:tbilisi":"/hotels/tbilisi-hotels-list-7612/",
 "GH:accra":"/hotels/accra-hotels-list-1274/",
 "HK:hong-kong":"/hotels/hong-kong-hotels-list-58/",
 "ID:bali":"/hotels/bali-hotels-list-723/",
 "IN:agra":"/hotels/agra-hotels-list-3318/",
 "IN:ahmedabad":"/hotels/ahmedabad-hotels-list-754/",
 "IN:bengaluru":"/hotels/bangalore-hotels-list-1355/",
 "IN:chennai":"/hotels/chennai-hotels-list-1235/",
 "IN:darjeeling":"/hotels/darjeeling-hotels-list-9538/",
 "IN:delhi":"/hotels/delhi-hotels-list-97962/",
 "IN:digha":"/hotels/digha-hotels-list-60072/",
 "IN:hyderabad":"/hotels/hyderabad-hotels-list-1364/",
 "IN:jaipur":"/hotels/jaipur-hotels-list-3288/",
 "IN:kochi":"/hotels/kochi-hotels-list-3616/",
 "IN:kovalam":"/hotels/kovalam-hotels-list-9810/",
 "IN:lakshadweep":"/hotels/lakshadweep-hotels-list-650314/",
 "IN:manali":"/hotels/manali-hotels-list-9903/",
 "IN:munnar":"/hotels/munnar-hotels-list-60136/",
 "IN:ooty":"/hotels/ooty-hotels-list-10050/",
 "IN:pune":"/hotels/pune-hotels-list-3838/",
 "IN:shimla":"/hotels/shimla-hotels-list-10251/",
 "IN:srinagar":"/hotels/srinagar-hotels-list-60191/",
 "IT:rome":"/hotels/rome-hotels-list-343/",
 "LK:colombo":"/hotels/colombo-hotels-list-810/",
 "MV:maldives":"/hotels/maldives-hotels-list-3880/",
 "MY:kuala-lumpur":"/hotels/kuala-lumpur-hotels-list-315/",
 "NL:amsterdam":"/hotels/amsterdam-hotels-list-176/",
 "QA:doha":"/hotels/doha-hotels-list-1401/",
 "SG:singapore":"/hotels/singapore-hotels-list-73/",
 "SK:bratislava":"/hotels/bratislava-hotels-list-4008/",
 "TH:bangkok":"/hotels/bangkok-hotels-list-359/",
 "TH:phuket":"/hotels/phuket-hotels-list-725/",
 "TR:istanbul":"/hotels/istanbul-hotels-list-532/",
 "ZA:cape-town":"/hotels/cape-town-hotels-list-683/",
});
export function tripDestinationHotelHref(slug:string,countryCode:string|null):string|null{
 if(typeof slug!=="string"||typeof countryCode!=="string"||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||! /^[A-Z]{2}$/.test(countryCode)||slug.length>140)return null;
 const key=countryCode+":"+slug;
 if(!Object.hasOwn(destinationHotelPaths,key))return null;
 const tracked=tripDirectHref("hotels");
 if(!tracked)return null;
 const url=new URL(tracked);
 url.pathname=destinationHotelPaths[key];
 return url.href;
}
/** A region page has no date or guest contract. Keep it separate from exact searches. */
export function tripRegionHotelHref(city:string,country:string){
 const listing=tripDestinationHotelHref(city.trim().toLowerCase().replaceAll(" ","-"),country);
 return listing&&new URL(listing).pathname.startsWith("/hotels/province/")?listing:null;
}
export const tripCampaigns=[
 {id:"trip-campaign-1582",title:"Trip.com campaign",category:"Travel essentials",href:"https://www.trip.com/web-contents/awake/growth/0/1582/1793677770430/?locale=en-xx&currency=USD&isHideNavBar=YES&transparentbar=1&wkp=1&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694556"},
 {id:"trip-uk-rail",title:"UK train tickets",category:"Trains & buses",href:"https://uk.trip.com/trains/uk?Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694598"},
 {id:"trip-campaign-1603",title:"Trip.com featured campaign",category:"Travel essentials",href:"https://www.trip.com/web-contents/awake/growth/0/1603/1794296773306/?locale=en-xx&currency=USD&isHideNavBar=YES&transparentbar=1&wkp=1&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694633"},
 {id:"trip-swiss-pass",title:"Swiss Travel Pass",category:"Trains & buses",href:"https://www.trip.com/sale/w/36318/swisstravelpass-zh-hk.html?locale=en-XX&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694640"},
] as const;

/** Public one-way results URL pattern; affiliate tracking retained. Verify
 * selected itinerary on the hosted site; not a fare API or availability claim.
 * Round trips are deliberately not encoded without a verified contract. */
export function tripFlightSearchHref(from:string,to:string,date:string,people:string,now=new Date()):string|null{
 if(!/^[A-Z]{3}$/.test(from)||! /^[A-Z]{3}$/.test(to)||from===to||! /^[1-8]$/.test(people)||! /^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const t=Date.parse(date+"T00:00:00Z"),today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||t<today||t>=today+365*86400000)return null;
 const base=tripDirectHref("flights");if(!base)return null;
 const url=new URL(base);url.pathname="/flights/showfarefirst";
 for(const [key,value] of Object.entries({dcity:from.toLowerCase(),acity:to.toLowerCase(),ddate:date,triptype:"ow",class:"y",quantity:people}))url.searchParams.set(key,value);
 return url.href;
}

/** Public hotel search URL, no supplier API call. Numeric city IDs are taken only
 * from the reviewed public city paths above. Other cities carry the exact
 * city/country as search text; hosted prefill still needs browser acceptance. */
export function tripArrivalHotelHref(city:string,country:string,checkin:string,checkout:string,adults:string,rooms:string,currency:string,now=new Date()):string|null{
 if(!/^[A-Z]{2}$/.test(country)||city.length<2||city.length>80||!/^[\p{L}\p{M}\p{N} .’'-]+$/u.test(city)||!/^[1-8]$/.test(adults)||!/^[1-8]$/.test(rooms)||Number(rooms)>Number(adults)||!["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"].includes(currency))return null;
 const date=(value:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;const ms=Date.parse(value+"T00:00:00Z");return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms:NaN;};
 const start=date(checkin),end=date(checkout),today=date(now.toISOString().slice(0,10)),day=86400000;
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<today||start>today+730*day||end-start<day||end-start>90*day)return null;
 const slug=city.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const landing=tripDestinationHotelHref(slug,country),id=landing?/-hotels-list-(\d+)\/$/.exec(new URL(landing).pathname)?.[1]:undefined;
 const base=tripDirectHref("hotels");if(!base)return null;
 const url=new URL(base);url.pathname="/hotels/list";
 const values={...(id?{city:id}:{}),searchWord:city+", "+country,checkin:checkin.replaceAll("-","/"),checkout:checkout.replaceAll("-","/"),adult:adults,crn:rooms,children:"0",curr:currency};
 for(const [key,value] of Object.entries(values))url.searchParams.set(key,value);
 return url.href;
}
