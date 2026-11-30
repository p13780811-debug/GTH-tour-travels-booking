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
export const tripCampaigns=[
 {id:"trip-campaign-1582",title:"Trip.com campaign",category:"Travel essentials",href:"https://www.trip.com/web-contents/awake/growth/0/1582/1793677770430/?locale=en-xx&currency=USD&isHideNavBar=YES&transparentbar=1&wkp=1&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694556"},
 {id:"trip-uk-rail",title:"UK train tickets",category:"Trains & buses",href:"https://uk.trip.com/trains/uk?Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694598"},
 {id:"trip-campaign-1603",title:"Trip.com featured campaign",category:"Travel essentials",href:"https://www.trip.com/web-contents/awake/growth/0/1603/1794296773306/?locale=en-xx&currency=USD&isHideNavBar=YES&transparentbar=1&wkp=1&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694633"},
 {id:"trip-swiss-pass",title:"Swiss Travel Pass",category:"Trains & buses",href:"https://www.trip.com/sale/w/36318/swisstravelpass-zh-hk.html?locale=en-XX&Allianceid=11527727&SID=337245420&trip_sub1=&trip_sub3=P21694640"},
] as const;
