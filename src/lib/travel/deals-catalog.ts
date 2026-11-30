import {tripDirectHref,tripCampaigns,type TripProduct} from "./trip-direct-affiliate";
import {flightPartnerPrograms} from "../flights/partners";
import {trackKlookDestination} from "./partner-search";

export type DealCategory = "Flights"|"Hotels"|"Trains & buses"|"Tours & experiences"|"Transfers"|"Car rentals"|"Travel essentials";
export type DealCard = {id:string;partner:string;category:DealCategory;title:string;description:string;href:string;image:string;kind:"partner_search"|"promo_code";tracking:"approved_link"|"supplier_widget"|"api_link";code?:string;expiresAt?:string};
const categoryFor=(group:string):DealCategory=>group==="Flights"?"Flights":group==="Airport transfers"?"Transfers":group==="Car rentals"?"Car rentals":group==="At destination"?"Tours & experiences":"Travel essentials";
const images:Record<DealCategory,string>={"Flights":"/images/mega/flights.jpg","Hotels":"/images/mega/hotels.jpg","Trains & buses":"/images/travel.jpg","Tours & experiences":"/images/mega/tours.jpg","Transfers":"/images/mega/transfers.jpg","Car rentals":"/images/mega/transfers.jpg","Travel essentials":"/images/travel.jpg"};
export const dealCategories=Object.keys(images) as DealCategory[];
/** Previously owner-approved static links and supplier-widget paths; never advertise a discount from these. */
export function fallbackDeals():DealCard[]{
 const cards:DealCard[]=flightPartnerPrograms.map(p=>{
  const category=categoryFor(p.group);
  return {id:p.slug,partner:p.name,category,title:p.name,description:p.detail,href:p.slug==="klook"?"/api/travel/klook-deals":"/flights/out/"+p.slug,image:images[category],kind:"partner_search",tracking:p.external?"approved_link":"supplier_widget"};
 });
 const hotel=trackKlookDestination(new URL("https://www.klook.com/destination/c178-goa/3-hotel/"),"gth_hotels_goa");
 if(hotel)cards.push({id:"klook-stays",partner:"Klook",category:"Hotels",title:"Goa hotels",description:"Browse the reviewed Goa hotel category; check prices and availability with the provider.",href:hotel,image:images.Hotels,kind:"partner_search",tracking:"approved_link"});
 cards.push({id:"12go",partner:"12Go",category:"Trains & buses",title:"12Go transport",description:"Search trains, buses and ferries through the existing independent affiliate handoff.",href:"/go/transport",image:images["Trains & buses"],kind:"partner_search",tracking:"approved_link"});
 cards.push({id:"nuitee",partner:"GTH Worldwide Stays",category:"Hotels",title:"Worldwide hotel stays",description:"Check rates and room availability for your dates.",href:"/app/hotels",image:images.Hotels,kind:"partner_search",tracking:"supplier_widget"});
 cards.push({id:"getyourguide",partner:"GetYourGuide",category:"Tours & experiences",title:"Guided tours",description:"Explore existing supplier-backed tours.",href:"/tours",image:images["Tours & experiences"],kind:"partner_search",tracking:"approved_link"});
 const products:readonly [TripProduct,DealCategory,string][]=[
  ["home","Travel essentials","Trip.com travel"],["hotels","Hotels","Trip.com hotels"],["flights","Flights","Trip.com flights"],["trains","Trains & buses","Trip.com trains"],["experiences","Tours & experiences","Trip.com attractions and tours"],
 ];
 for(const [product,category,title] of products){
  const href=tripDirectHref(product);
  if(href)cards.push({id:"trip-"+product,partner:"Trip.com",category,title,description:"Explore supplier search and check current terms, prices and availability.",href,image:images[category],kind:"partner_search",tracking:"approved_link"});
 }
 for(const campaign of tripCampaigns)cards.push({...campaign,partner:"Trip.com",description:"Publisher-supplied campaign link. Check current eligibility and terms with Trip.com.",image:images[campaign.category],kind:"partner_search",tracking:"approved_link"});
 return cards;
}
export function interleaveDeals(cards:readonly DealCard[]):DealCard[]{
 const groups=dealCategories.map(category=>cards.filter(c=>c.category===category));
 const result:DealCard[]=[];
 for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const group of groups)if(group[i])result.push(group[i]);
 return result;
}
