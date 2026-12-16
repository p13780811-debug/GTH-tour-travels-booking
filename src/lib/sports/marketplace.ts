import "server-only";
import type {Metadata} from "next";
import {PRIMARY_ORIGIN,isPublicLaunch,safeStructuredData} from "@/lib/seo/site";
import {stadiums,findStadium} from "@/lib/travel/stadiums";
import {ticketDestinations,validTicketDestination} from "@/lib/travel/stadium-ticket-destinations";
import {venueLocations} from "@/lib/travel/stadium-concierge";
import {LUXURY_VISUALS} from "@/lib/destinations/visual-media";
import {isSport,type Sport} from "./core";
import type {PublicMatch} from "./hub";

export const sportCopy:Record<Sport,{name:string;title:string;description:string}>={
  cricket:{name:"Cricket",title:"Cricket fixtures, odds & match-day travel",description:"Explore IPL and international T20, ODI and Test cricket fixtures, cached market insights, official competition sources and cricket stadium travel."},
  football:{name:"Football",title:"Football fixtures, odds & match-day travel",description:"Follow Premier League and Champions League fixtures, cached scores and market probabilities, official football ticket sources and stadium travel."},
  tennis:{name:"Tennis",title:"Tennis tournament fixtures, odds & travel",description:"Explore ATP and WTA tournament fixtures, cached market insights, official Grand Slam ticket sources and travel planning. Venue details appear only when confirmed."}
};
export type CollectionMode="sports"|"predictions"|Sport;
export function collectionInfo(mode:CollectionMode){
  if(isSport(mode))return {...sportCopy[mode],path:"/sports/"+mode};
  if(mode==="predictions")return {name:"Predictions",title:"Sports predictions & market probability insights",description:"Explore cached cricket, football and tennis market-implied probabilities, fixture analysis, official sources and match-day travel. No guaranteed predictions or fabricated scores.",path:"/predictions"};
  return {name:"Sports",title:"Sports marketplace — fixtures, tickets & travel",description:"Discover cricket, football and tennis fixtures, cached odds and scores, 11 stadium guides, official ticket directories and connected hotels, flights and transfers.",path:"/sports"};
}
const absolute=(path:string)=>new URL(path,PRIMARY_ORIGIN).toString();
function metadata(title:string,description:string,path:string):Metadata{
  const url=absolute(path),image=absolute(LUXURY_VISUALS.tickets);
  return {title:title+" | GTH PRO",description,alternates:{canonical:url},robots:{index:isPublicLaunch(),follow:isPublicLaunch()},
    openGraph:{type:"website",siteName:"GTH PRO Global",title,description,url,images:[{url:image,alt:"Sports travel editorial illustration"}]},
    twitter:{card:"summary_large_image",title,description,images:[image]}};
}
export function collectionMetadata(mode:CollectionMode):Metadata{
  const info=collectionInfo(mode);return metadata(info.title,info.description,info.path);
}
export function matchMetadata(m:PublicMatch):Metadata{
  const city=m.links.city?" in "+m.links.city:"";
  const title=m.title+" — "+m.label+" match analysis"+city;
  const description=m.title+" · "+m.start.slice(0,10)+city+". Review "+(m.insight&&m.status==="upcoming"?"cached market-implied probabilities":"available fixture information")+" and official ticket sources, venue guides and match-day travel. Not a betting guarantee.";
  return metadata(title,description,"/predictions/"+m.predictionSlug);
}
type Crumb={name:string;path:string};
function breadcrumbs(items:Crumb[]){
  return {"@type":"BreadcrumbList",itemListElement:[{name:"Home",path:"/"},...items].map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:absolute(item.path)}))};
}
export function collectionSchema(mode:CollectionMode){
  const info=collectionInfo(mode);
  const crumbs:Crumb[]=isSport(mode)?[{name:"Sports",path:"/sports"},{name:info.name,path:info.path}]:[{name:info.name,path:info.path}];
  return {"@context":"https://schema.org","@graph":[{"@type":"CollectionPage",name:info.title,description:info.description,url:absolute(info.path)},breadcrumbs(crumbs)]};
}
export function matchSchema(m:PublicMatch){
  const path="/predictions/"+m.predictionSlug;
  const venue=m.venueSlug?findStadium(m.venueSlug):undefined;
  // No inferred venue, attendance, availability, price or event-specific offer.
  // Official competition directories are related links, not verified offers.
  const event:Record<string,unknown>={"@type":m.label==="Concerts"?"Event":"SportsEvent",name:m.title,startDate:m.start,url:absolute(path),description:m.title+" — "+m.label+"; "+(m.source==="reviewed"?"reviewed fixture calendar":"cached provider fixture")};
  if(venue)event.location={"@type":"Place",name:venue.name,address:{"@type":"PostalAddress",addressLocality:venue.city,addressCountry:venue.countryCode}};
  if(m.sourceUrl&&validTicketDestination(m.sourceUrl))event.sameAs=m.sourceUrl;
  if(m.links.tickets.startsWith("https://")&&validTicketDestination(m.links.tickets))event.relatedLink=m.links.tickets;
  return {"@context":"https://schema.org","@graph":[event,breadcrumbs([{name:"Predictions",path:"/predictions"},{name:m.title,path}])]};
}
export function jsonLd(data:Record<string,unknown>){return safeStructuredData(data);}
export function directories(scope?:Sport){
  const sport=scope?sportCopy[scope].name:null;
  return {venues:stadiums.filter(v=>!sport||v.sports.some(s=>s===sport)),portals:ticketDestinations.filter(t=>(!sport||t.sport===sport)&&t.kind!=="authorized-marketplace"&&validTicketDestination(t.url))};
}
export function venueIntelligence(slug:string|null){
  if(!slug)return null;
  const venue=findStadium(slug);
  if(!venue)return null;
  return {name:venue.name,overview:venue.overview,seating:venue.seating,transit:venueLocations[venue.slug]?.transit??null};
}
