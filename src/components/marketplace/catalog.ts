import {withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {featuredDestinationSlugs} from "@/lib/destinations/featured-order";
import {locationPhotoCandidates} from "@/lib/media/locationMedia";
import {resolveBanners} from "@/lib/partners/resolve-banners";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";
import {resolveHomepageDiscoveryPhoto,type HomepageDiscoveryCard} from "@/components/home/homepageDiscoveryMedia";
import library from "@/components/home/homepage-visual-library.json";

// One editorial registry. All actions are local, reviewed routes, never user input.
type Card = HomepageDiscoveryCard;
const city = (title:string, country:string, detail:string, href:string):Card =>
  ({city:title, title, country, detail, href});
const editorial = (title:string, detail:string, href:string, image:string):Card =>
  ({title,detail,href,exactEditorial:image});
const locations = [
  ["Amsterdam","NL","Netherlands"],["Barcelona","ES","Spain"],["Athens","GR","Greece"],
  ["Jaipur","IN","India"],["Cape Town","ZA","South Africa"],["Melbourne","AU","Australia"],
  ["Bangkok","TH","Thailand"],["Paris","FR","France"],["Goa","IN","India"],["Bali","ID","Indonesia"],
];
const guides = locations.map(([name,code,country])=>city(name,code,country,
  "/destinations/"+name.toLowerCase().replaceAll(" ","-")+"?country="+encodeURIComponent(country)));
const hubs = [
  ["Dubai","AE","DXB"],["Singapore","SG","SIN"],["Mumbai","IN","BOM"],
  ["Kolkata","IN","CCU"],["London","GB","LHR"],["Tokyo","JP","HND"],["Bangkok","TH","BKK"],["Paris","FR","CDG"],["Melbourne","AU","MEL"],
].map(([name,code,iata])=>city(name,code,iata+" · Airport guide","/travel/airports/"+iata.toLowerCase()));
const stays = [
  ["Goa","IN"],["Dubai","AE"],["Singapore","SG"],["Bangkok","TH"],["London","GB"],["Tokyo","JP"],["Mumbai","IN"],["Paris","FR"],["Kolkata","IN"],
].map(([name,code])=>city(name,code,"Explore stays","/hotels?city="+encodeURIComponent(name)+"&country="+code));
const routes = ["flights","train","bus","ferry","cars","transfers","cruises"];
const travel:Card[] = routes.map(route=>{
  const item=library.find(s=>s.id==="transport")?.cards.find(c=>"file" in c&&c.file===route+"-01.webp");
  if(!item)throw Error("Missing travel card "+route);
  return {...item,file:route+"-02.webp",href:"/"+route};
});
travel.push({title:"Travel insurance",detail:"Explore coverage options",href:"/insurance",category:"insurance",file:"insurance-01.webp"});
const venues:Card[] = library.find(s=>s.id==="events")?.cards.slice() ?? [];
venues.push(
  {...city("Singapore","SG","Singapore","/stadiums/singapore-national-stadium"),title:"Singapore National Stadium",venue:"singapore-national-stadium"},
  {...city("Tokyo","JP","Tokyo","/stadiums/tokyo-dome"),title:"Tokyo Dome",venue:"tokyo-dome"}
);
const property = [
  {title:"Project registry",detail:"Research registrations",href:"/real-estate/registry",category:"property",file:"property-01.webp"},
  city("Mumbai","IN","Mumbai City registrations","/real-estate/registry?district=Mumbai%20City"),
  editorial("Buyer tools","Plan your budget","/real-estate/tools","/images/app/property.webp"),
  city("Dubai","AE","International markets","/real-estate/worldwide"),
  {...city("Kolkata","IN","Regional property research","/real-estate/markets"),title:"Property markets"},
  {...city("London","GB","Before you choose","/real-estate/guides"),title:"Buyer guides"},
];
const tender = [
  {title:"Source coverage",detail:"Explore public sources",href:"/tender/coverage",category:"tender",file:"tender-01.webp"},
  city("Kolkata","IN","Search notices","/tender?q=Kolkata"),
  city("Mumbai","IN","Search notices","/tender?q=Mumbai"),
  city("Dubai","AE","Search notices","/tender?q=Dubai"),
  city("Singapore","SG","Search notices","/tender?q=Singapore"),
  city("London","GB","Search notices","/tender?q=London"),
  city("Jaipur","IN","Search notices","/tender?q=Jaipur"),
];
const shelves = {
  guides:["Explore city guides",guides], hubs:["Plan your airport arrival",hubs],
  stays:["Find your next stay",stays], travel:["Plan your journey",travel],
  venues:["Discover match-day venues",venues], property:["Research your next property",property],
  tender:["Explore tender opportunities",tender],
} satisfies Record<string,[string,Card[]]>;
const journey = ["travel","guides"] as const;
const explore = ["guides","travel"] as const;
const match = ["venues","travel"] as const;
export const placements = {
  hotels:["guides","travel"],flights:["hubs","travel"],travel:["guides","venues"],transport:journey,
  train:journey,bus:journey,cars:["hubs","travel"],transfers:["hubs","travel"],ferry:journey,
  cruises:explore,insurance:journey,tours:["stays","travel"],activities:["stays","travel"],
  attractions:explore,destinations:["travel","hubs"],guides:explore,blog:explore,
  stadiums:match,sports:match,predictions:match,tickets:match,"real-estate":["property"],tender:["tender"],
} as const;
export type Placement=keyof typeof placements;
const featuredCities = new Set<string>(featuredDestinationSlugs);
// These city originals already appear in the default destination landing grid.
export function featuredHubPhotos(){
  return hubs.flatMap(({city,country})=>
    city&&country&&featuredCities.has(city.toLowerCase())?locationPhotoCandidates({city,country}).slice(0,1).map(photo=>photo.path):[]);
}
export function marketplaceRows(page:Placement,reservedPhotos:readonly string[]=[]){
  const bookedPhotos = page==="hotels"||page==="travel"||page==="train"||page==="cars"||page==="transfers"
    ?resolveBanners(page).map(({photo})=>photo.url)
    :page==="destinations"?featuredHubPhotos():[];
  // Same city, distinct reviewed original. Allocate from the server, rather
  // than waiting for browser hydration to hide a duplicate card.
  const media=withDestinationPhotoOriginals(createMediaResolverSession([...reservedPhotos,...bookedPhotos]));
  return placements[page].map(id=>{
    const [title,items]=shelves[id];
    const cards: (Card & {photo:NonNullable<ReturnType<typeof resolveHomepageDiscoveryPhoto>>})[]=items.flatMap((item,index)=>{
      if(item.href==="/"+page)return [];
      // The intercity workspace already features Paris before hydration.
      if(page==="bus"&&item.city==="Paris")return [];
      // Supplemental shelf photographs must not reorder legacy curated galleries.
      const photo=resolveHomepageDiscoveryPhoto(media,"market-"+id+"-"+index,item,true);
      return photo?[{...item,photo}]:[];
    });
    return {id,title,cards};
  }).filter(row=>row.cards.length>0);
}

/** The landing grid owns its hero photos; the shelf and partner strip each
 * claim a distinct original before the directory fills the remaining slots. */
export function destinationMarketplaceMedia(){
  const shelf=marketplaceRows("destinations").flatMap(row=>row.cards.map(({photo})=>photo.url));
  const reserved=[...featuredHubPhotos(),...shelf];
  const spotlightSession=withDestinationPhotoOriginals(createMediaResolverSession(reserved));
  const spotlightPhotos=resolveBanners("destinations",spotlightSession).map(({photo})=>photo.url);
  return {spotlightSession,directoryReservedPhotos:[...shelf,...spotlightPhotos]};
}
