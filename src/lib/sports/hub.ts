import "server-only";
import {stadiums,upcomingStadiumEvents,findStadium} from "@/lib/travel/stadiums";
import {eventHotelBookingHref} from "@/lib/travel/hotel-routing";
import {destinationFlightHref} from "@/lib/destinations/ecosystem";
import {transportMarketplaceHref} from "@/lib/travel/transport-marketplace-context";
import {ticketDestinations} from "@/lib/travel/stadium-ticket-destinations";
import {combine,selectMatches,LEAGUES,TTL,guardedRefresh,canSpend,providerCost,type Match,type HubQuery,type League,type Feed} from "./core";
import {oddsProvider} from "./providers/odds";
import {readSportsStore,claimRefresh,finishCircuit,writeMetadata,writeSnapshot,productionSports} from "./store";

function reviewed(now:Date):Match[]{
  return stadiums.flatMap(venue=>upcomingStadiumEvents(venue,now).map(event=>{
    const group=event.sport==="Cricket"?"cricket":event.sport==="Football"?"football":"other";
    const league=event.sport==="Cricket"&&event.label.includes("Test")?"cricket_test_match":null;
    return {id:"reviewed-"+venue.slug+"-"+event.starts,league,group,label:event.sport,title:event.label,home:"",away:"",
      start:event.starts,dateOnly:true,status:"upcoming",source:"reviewed",updatedAt:0,scoreUpdatedAt:null,oddsUpdatedAt:null,scores:[],insight:null,venueSlug:venue.slug,sourceUrl:event.url} satisfies Match;
  }));
}
function localDay(iso:string,tz:string){
  const parts=new Intl.DateTimeFormat("en",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(iso));
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k)?.value).join("-");
}
// Odds API does not provide venue/city in this feed. Never infer from a team,
// league or home designation. Only exact reviewed fixture/team/local-day matches.
function matchReviewed(match:Match,events:Match[]):Match|null{
  if(match.league!=="cricket_test_match")return null;
  const candidates=events.filter(event=>{
    if(event.league!==match.league||!event.venueSlug)return false;
    const venue=findStadium(event.venueSlug);
    if(!venue||localDay(match.start,venue.timeZone)!==event.start)return false;
    const teams=/^(.+?) vs (.+?) (?:Boxing Day Test|150th Anniversary Test)$/.exec(event.title);
    return teams&&[match.home,match.away].sort().join("|")===[teams[1],teams[2]].sort().join("|");
  });
  return candidates.length===1?candidates[0]:null;
}
function links(match:Match){
  const venue=match.venueSlug?findStadium(match.venueSlug):null;
  const portalId=match.league==="soccer_uefa_champs_league"?"uefa":
    match.league?.includes("wimbledon")?"wimbledon":match.league?.includes("aus_open")?"ausopen":
    match.league?.includes("french_open")?"roland":match.league?.includes("us_open")?"usopen":null;
  const portal=ticketDestinations.find(d=>d.id===portalId&&d.kind==="official-tickets");
  return {
    tickets:portal?.url??"/tickets/sports",ticketLabel:portal?"Competition ticket portal":"Find ticket sources",
    stadium:venue?"/stadiums/"+venue.slug:null,
    city:venue?.city??null,venue:venue?.name??null,
    hotels:venue?eventHotelBookingHref(venue.city,venue.countryCode):"/hotels",
    flights:venue?destinationFlightHref(venue.flightCity??venue.city,venue.countryCode):"/flights",
    transport:venue?transportMarketplaceHref("transfer",{from:"",to:venue.city+", "+venue.countryCode,date:"",returnDate:"",people:"",currency:"",locale:""}):"/transport",
  };
}
export async function getHub(query:HubQuery,now=new Date()){
  const store=await readSportsStore(),events=reviewed(now),matched=new Set<string>();
  const provider=combine(store.snapshots,now.getTime()).map(m=>{
    const reference=matchReviewed(m,events);
    if(!reference)return m;
    matched.add(reference.id);
    return {...m,venueSlug:reference.venueSlug,sourceUrl:reference.sourceUrl};
  });
  const selected=selectMatches([...provider,...events.filter(e=>!matched.has(e.id))],query);
  return {
    matches:selected.map(m=>({...m,links:links(m),
      oddsStale:m.oddsUpdatedAt!==null&&now.getTime()-m.oddsUpdatedAt>TTL.odds*1000,
      scoreStale:m.scoreUpdatedAt!==null&&now.getTime()-m.scoreUpdatedAt>TTL.scores*1000})),
    leagues:Object.entries(LEAGUES).map(([id,v])=>({id,...v,active:store.metadata&&now.getTime()-store.metadata.fetchedAt<TTL.metadata*1000?store.metadata.active.includes(id as League):null})),
    state:provider.length?"cached":"reviewed",asOf:store.snapshots.length?Math.max(...store.snapshots.map(s=>s.fetchedAt)):null,
  };
}
export async function refreshSports(league:League,feed:Feed){
  const provider=oddsProvider();
  const token=crypto.randomUUID();
  return guardedRefresh(Boolean(provider)&&productionSports(),
    ()=>claimRefresh(league,feed,token),
    async()=>{
      if(!provider)throw new Error("Provider unavailable");
      // Fetch free quota evidence before each paid endpoint; metadata is stored
      // for an hour but the account-wide remaining-credit check is never stale.
      const {catalog,remaining}=await provider.metadata();
      await writeMetadata(catalog);
      if(!catalog.active.includes(league)||!canSpend(remaining,providerCost(feed)))throw new Error("Provider quota or coverage unavailable");
      return (await provider.load(league,feed,remaining)).snapshot;
    },async snapshot=>{await writeSnapshot(snapshot);await finishCircuit(token,true);},()=>finishCircuit(token,false));
}
export type HubData=Awaited<ReturnType<typeof getHub>>;
