"use client";
import {useRef,useState} from "react";
import {ArrowRight,Hotel,Compass,ShieldCheck,BusFront,CarFront,ChevronLeft,ChevronRight,Globe2,Plane,Route,Ship,Ticket,TrainFront} from "lucide-react";
import GroundCityInput from "./GroundCityInput";
import {transportBookingHref,type JourneyContext,type MarketplaceMode,type TransportBookingService} from "@/lib/travel/transport-marketplace-context";
import {CURRENCIES} from "@/lib/router/deepLinkFactory";
type Card={title:string;description:string;photo:string;service:TransportBookingService;to?:string;from?:string;region?:string};
const transport=(file:string)=>"/images/transport/"+file+".webp";
const city=(file:string)=>"/images/cities/"+file+".jpg";
const categories=[
 {id:"train",label:"Trains",Icon:TrainFront,photo:transport("train-01")},
 {id:"bus",label:"Buses",Icon:BusFront,photo:transport("bus-01")},
 {id:"cars",label:"Car rentals",Icon:CarFront,photo:transport("cars-01")},
 {id:"transfer",label:"Airport transfers",Icon:Route,photo:transport("transfers-01")},
 {id:"airport-bus",label:"Airport trains & buses",Icon:BusFront,photo:transport("bus-02")},
 {id:"pass",label:"Rail passes",Icon:Ticket,photo:transport("train-02")},
 {id:"ferry",label:"Ferries",Icon:Ship,photo:transport("ferry-01")},
 {id:"cruise",label:"Cruises",Icon:Ship,photo:transport("cruises-01")},
 {id:"flight",label:"Flights",Icon:Plane,photo:transport("flights-01")},
] as const;
const railMarkets=[["India · exact stations",""],["Japan trains","worldwide"],["Europe trains","worldwide"],["Korea trains","worldwide"],["China trains","worldwide"],["Taiwan trains","worldwide"],["Worldwide rail","worldwide"]] as const;
const route=(title:string,photo:string,service:TransportBookingService,from?:string,to?:string,region?:string):Card=>({title,photo,service,description:"Explore journey options · confirm live availability",from,to,region});
const featured:Record<string,Card[]>={
 train:[route("Mumbai → Pune",city("pune"),"train","Mumbai, IN","Pune, IN"),route("Tokyo → Kyoto",city("tokyo"),"train","Tokyo, JP","Kyoto, JP","worldwide"),route("London → Edinburgh",city("edinburgh"),"train","London, GB","Edinburgh, GB","worldwide"),route("Seoul → Busan",city("seoul"),"train","Seoul, KR","Busan, KR","worldwide"),route("Delhi → Jaipur",city("jaipur"),"train","Delhi, IN","Jaipur, IN")],
 bus:[route("Mumbai → Pune",city("pune"),"bus","Mumbai, IN","Pune, IN"),route("Delhi → Jaipur",city("jaipur"),"bus","Delhi, IN","Jaipur, IN"),route("Kolkata → Digha",city("digha"),"bus","Kolkata, IN","Digha, IN"),route("Bangkok → Chiang Mai",city("bangkok"),"bus","Bangkok, TH","Chiang Mai, TH"),route("Singapore → Kuala Lumpur",city("kuala-lumpur"),"bus","Singapore, SG","Kuala Lumpur, MY")],
 cars:[route("Dubai self-drive",city("dubai"),"qeeq",undefined,"Dubai, AE"),route("Goa car rental",city("goa"),"qeeq",undefined,"Goa, IN"),route("Bali road trip",city("bali"),"localrent",undefined,"Bali, ID"),route("Cape Town road trip",city("cape-town"),"qeeq",undefined,"Cape Town, ZA"),route("London car rental",city("london"),"qeeq",undefined,"London, GB")],
 transfer:[route("Dubai airport pickup",city("dubai"),"kiwitaxi",undefined,"Dubai, AE"),route("Singapore airport transfer",city("singapore"),"intui",undefined,"Singapore, SG"),route("Bangkok private ride",city("bangkok"),"quick-transfer",undefined,"Bangkok, TH"),route("Mumbai airport pickup",city("mumbai"),"transfer",undefined,"Mumbai, IN"),route("Paris airport transfer",city("paris"),"intui",undefined,"Paris, FR")],
 "airport-bus":[route("Tokyo airport rail",city("tokyo"),"airport-train",undefined,"Tokyo, JP"),route("London airport coach",city("london"),"airport-bus",undefined,"London, GB"),route("Singapore airport connections",city("singapore"),"airport-bus",undefined,"Singapore, SG"),route("Mumbai airport connections",city("mumbai"),"airport-bus",undefined,"Mumbai, IN"),route("Seoul airport rail",city("seoul"),"airport-train",undefined,"Seoul, KR")],
 pass:[route("Japan Rail Pass",city("tokyo"),"pass"),route("Eurail Global Pass",city("vienna"),"pass"),route("Swiss Travel Pass",city("zurich"),"pass"),route("Korea Korail Pass",city("seoul"),"pass")],
 ferry:[route("Phuket → Koh Phi Phi",city("phuket"),"ferry","Phuket, TH","Koh Phi Phi, TH"),route("Andaman island crossings",city("andaman"),"ferry",undefined,"Andaman, IN"),route("Greek island crossings",city("athens"),"ferry",undefined,"Athens, GR"),route("Hong Kong harbour",city("hong-kong"),"ferry",undefined,"Hong Kong, HK"),route("Bali island connections",city("bali"),"ferry",undefined,"Bali, ID")],
 cruise:[route("Singapore sailings",city("singapore"),"cruise",undefined,"Singapore"),route("Dubai cruises",city("dubai"),"cruise",undefined,"Dubai"),route("Mumbai sailings",city("mumbai"),"cruise",undefined,"Mumbai"),route("Miami cruise holidays",city("miami"),"cruise",undefined,"Miami"),route("Mediterranean cruises",city("rome"),"cruise",undefined,"Rome")],
 flight:[route("Mumbai → Dubai",city("dubai"),"flight","BOM","DXB"),route("London → New York",city("new-york"),"flight","LHR","JFK"),route("Singapore → Bangkok",city("bangkok"),"flight","SIN","BKK"),route("Paris → Rome",city("rome"),"flight","CDG","FCO"),route("Tokyo → Seoul",city("seoul"),"flight","HND","ICN")],
};
const offers:Card[]=[
 {title:"Global car rental",description:"Worldwide rental search",photo:transport("cars-02"),service:"qeeq"},
 {title:"Regional car rental",description:"Choose a supported destination",photo:transport("cars-01"),service:"localrent"},
 {title:"Private airport rides",description:"Connected private transfer search",photo:transport("transfers-02"),service:"kiwitaxi"},
 {title:"Airport pickups",description:"Connected airport pickup search",photo:transport("transfers-01"),service:"intui"},
 {title:"Quick transfer search",description:"Compact provider form",photo:transport("bus-02"),service:"quick-transfer"},
 {title:"More flight options",description:"Additional connected flight search",photo:transport("flights-02"),service:"kiwi"},
 {title:"Rail travel passes",description:"Compare existing pass options",photo:transport("train-02"),service:"pass"},
 {title:"Cruise holidays",description:"Reviewed cruise collections",photo:transport("cruises-02"),service:"cruise"},
];
const field="block h-12 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--text)]";
const action="gth-btn-gold inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold";
function Rail({title,cards,href}:{title:string;cards:Card[];href:(card:Card)=>string}){
 const row=useRef<HTMLDivElement>(null);
 if(!cards.length)return null;
 const scroll=(direction:number)=>row.current?.scrollBy({left:direction*Math.max(220,row.current.clientWidth*.85),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 return <section className="min-w-0" aria-label={title}><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold sm:text-xl">{title}</h2><div className="flex gap-1"><button type="button" className="gth-btn grid size-10 place-items-center rounded-full" aria-label={"Previous "+title} onClick={()=>scroll(-1)}><ChevronLeft size={18}/></button><button type="button" className="gth-btn grid size-10 place-items-center rounded-full" aria-label={"Next "+title} onClick={()=>scroll(1)}><ChevronRight size={18}/></button></div></div>
 <div ref={row} tabIndex={0} className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto pb-3" aria-label={title+" cards"}>{cards.map(card=><a key={card.title} href={href(card)} target="_blank" rel="noopener noreferrer" className="group flex w-[min(78vw,280px)] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]">{card.photo?<img src={card.photo} alt="Representative travel photograph" loading="lazy" className="aspect-[16/10] w-full object-cover"/>:<div className="flex aspect-[16/10] items-center justify-center bg-[var(--bg)]"><Route size={32} aria-hidden="true"/></div>}<div className="flex flex-1 flex-col p-4"><h3 className="text-base font-semibold">{card.title}</h3><p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{card.description}</p><span className="mt-auto inline-flex min-h-11 items-center gap-1 pt-2 text-sm font-semibold">Explore <ArrowRight size={13}/></span></div></a>)}</div></section>;
}
export default function TransportMarketplaceLanding({initialJourney,initialMode,today,latest}:{initialJourney:JourneyContext;initialMode:MarketplaceMode;today:string;latest:string}){
 const [selected,setSelected]=useState<TransportBookingService>(initialMode==="kiwi"?"flight":initialMode),[journey,setJourney]=useState(initialJourney),[railRegion,setRailRegion]=useState(""),[market,setMarket]=useState(0);
 const active=categories.find(c=>c.id===selected)??categories[0];
 const change=(key:keyof JourneyContext,value:string)=>setJourney(old=>({...old,[key]:value}));
 const href=(card:Card)=>transportBookingHref(card.service,{...journey,...(card.from?{from:card.from}:{}),...(card.to?{to:card.to}:{})},card.region??railRegion);
 const modeOffers=offers.filter(card=>selected==="cars"?["qeeq","localrent"].includes(card.service):selected==="transfer"?["kiwitaxi","intui","quick-transfer"].includes(card.service):selected==="flight"?card.service==="kiwi":selected==="train"?card.service==="pass":card.service===selected);
 const related=offers.filter(card=>!modeOffers.includes(card));
 const used=new Set<string>([active.photo]);
 const unique=(cards:Card[])=>cards.map(card=>{if(used.has(card.photo))return {...card,photo:""};used.add(card.photo);return card;});
 const popular=unique(featured[selected]??featured.train);
 const bookingOptions=unique(modeOffers);
 const other=unique(categories.filter(c=>c.id!==selected).map(c=>({title:c.label,description:"Open dedicated search in a new tab",photo:c.photo,service:c.id})));
 const relatedUnique=unique(related);
 const cityName=journey.to.replace(/,\s*[A-Z]{2}$/,"").trim();
 const countryCode=/,\s*([A-Z]{2})$/.exec(journey.to)?.[1];
 const staysHref="/travel?"+new URLSearchParams({travelMode:"hotels",tripCity:cityName,...(countryCode?{tripCountry:countryCode}:{}),...(journey.currency?{tripCurrency:journey.currency}:{})})+"#travel-search";
 const toursHref="/tours?"+new URLSearchParams({city:cityName,...(countryCode?{country:countryCode}:{})});
 const activitiesHref="/activities?"+new URLSearchParams({city:cityName,...(countryCode?{country:countryCode}:{})});
 const services=[{label:"Hotels",Icon:Hotel,url:staysHref},{label:"Tours",Icon:Compass,url:toursHref},{label:"Activities & attractions",Icon:Ticket,url:activitiesHref},{label:"Travel protection",Icon:ShieldCheck,url:"/insurance"},{label:"Local mobility",Icon:BusFront,url:"/mobility"},{label:"Airport services",Icon:Plane,url:"/travel/airports"}];
 return <>
 <header data-transport-hero={active.id} className="relative isolate min-w-0 overflow-hidden"><img src={active.photo} alt={active.label+" representative photograph"} fetchPriority="high" className="h-64 w-full object-cover sm:h-80 lg:h-96"/><div className="absolute inset-x-0 bottom-10 mx-auto w-full max-w-7xl px-4 sm:px-6"><div className="w-fit max-w-full rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 p-4 text-[var(--text)]"><div className="flex flex-wrap items-center gap-3"><h1 className="text-4xl font-bold sm:text-5xl">Transport</h1><span className="gth-glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs"><Globe2 size={15}/>Around the world</span></div><p className="mt-2 text-sm text-[var(--text-soft)]">Plan your journey by air, land and sea.</p></div></div></header>
 <div className="relative mx-auto -mt-6 w-full max-w-7xl min-w-0 space-y-8 px-4 pb-12 sm:px-6 lg:space-y-10">
 <section className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-sm" aria-label="Transport search">
 <nav aria-label="Choose transport service" className="grid min-w-0 grid-cols-2 gap-2 rounded-t-2xl p-2 sm:grid-cols-3 lg:grid-cols-5">
 {categories.map(({id,label,Icon})=><a key={id} href={transportBookingHref(id,journey,id==="train"?railRegion:undefined)} target="_blank" rel="noopener noreferrer" onClick={()=>{setSelected(id);setMarket(0);setRailRegion("");}} aria-current={selected===id?"page":undefined} className={(selected===id?"gth-btn-gold":"gth-btn")+" inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-center text-xs font-semibold"}><Icon size={18}/>{label}</a>)}
  {services.map(({label,Icon,url})=><a key={label} href={url} target="_blank" rel="noopener noreferrer" className="gth-btn inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-center text-xs font-semibold"><Icon size={18} aria-hidden="true"/>{label}</a>)}
 </nav>
 <div className="min-w-0 border-t border-[var(--border)] p-4">
 {selected==="train"&&<div role="group" aria-label="Rail search region" className="mb-4 flex min-w-0 gap-2 overflow-x-auto pb-2">{railMarkets.map(([label,value],index)=><button type="button" key={label} aria-pressed={market===index} onClick={()=>{setMarket(index);setRailRegion(value);}} className={(market===index?"gth-btn-gold":"gth-btn")+" min-h-10 shrink-0 whitespace-nowrap rounded-full px-3 text-xs"}>{label}</button>)}</div>}
 {selected==="airport-bus"&&<div className="mb-4 flex gap-2"><a className="gth-btn rounded-xl px-4 py-2" target="_blank" rel="noopener noreferrer" href={transportBookingHref("airport-train",journey)}>Airport trains</a><a className="gth-btn rounded-xl px-4 py-2" target="_blank" rel="noopener noreferrer" href={transportBookingHref("airport-bus",journey)}>Airport buses</a></div>}
 <form action={"/transport/book/"+selected} method="GET" target="_blank" rel="noopener noreferrer" className="grid min-w-0 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_.65fr_auto]">
 {selected==="train"&&railRegion&&<input type="hidden" name="railRegion" value={railRegion}/>}
 {journey.currency&&<input type="hidden" name="currency" value={journey.currency}/>}
 {journey.locale&&<input type="hidden" name="locale" value={journey.locale}/>}
 {journey.returnDate&&<input type="hidden" name="returnDate" value={journey.returnDate}/>}
 <label className="min-w-0 space-y-1 text-xs font-semibold">From (optional)<input name="from" value={journey.from} onChange={e=>change("from",e.target.value)} placeholder="Origin city or IATA" maxLength={80} className={field}/></label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Destination<GroundCityInput name="to" value={journey.to} onValue={v=>change("to",v)} placeholder="City, country or airport" className={field}/></label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Departure date<input type="date" name="date" min={today} max={latest} value={journey.date} onChange={e=>change("date",e.target.value)} className={field}/></label>
 <label className="min-w-0 space-y-1 text-xs font-semibold">Travellers<select name="people" value={journey.people} onChange={e=>change("people",e.target.value)} className={field}>{Array.from({length:8},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button type="submit" className={action}>Search <ArrowRight size={16}/></button>
 </form>
 <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-soft)]"><label>Currency <select aria-label="Currency preference" className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-2" value={journey.currency} onChange={e=>change("currency",e.target.value)}><option value="">Provider default</option>{CURRENCIES.map(code=><option key={code}>{code}</option>)}</select></label><span>{journey.to?"Destination saved for every booking tab: "+journey.to:"Enter a destination once and use it across transport searches."} Each booking opens in a new tab. Provider-owned fields may need confirmation.</span><button type="button" className="underline" onClick={()=>setJourney(initialJourney)}>Reset journey</button></div>
 </div></section>
 <div className="grid min-w-0 gap-5 lg:grid-cols-2"><Rail title={active.label+" · Popular journeys (inspiration)"} cards={popular} href={href}/><Rail title="Featured booking options" cards={bookingOptions} href={href}/><Rail title="Related travel services" cards={relatedUnique} href={href}/></div>
 <Rail title="Explore other transport options" cards={other} href={href}/>
 <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><h2 className="font-semibold">Complete your journey</h2><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{[{title:"Hotels",photo:transport("hotel-01"),url:staysHref},{title:"Tours & activities",photo:transport("tour-01"),url:toursHref},{title:"Travel protection",photo:transport("insurance-01"),url:"/insurance"}].map(card=><a key={card.title} href={card.url} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-xl border border-[var(--border)]"><img src={card.photo} alt={card.title+" illustration"} loading="lazy" className="aspect-[16/9] w-full object-cover"/><span className="block p-3 text-sm font-semibold">{card.title} →</span></a>)}</div></section>
 <p className="text-xs text-[var(--text-soft)]">Photographs are representative editorial imagery, not supplier inventory. Verify availability and final fares with the booking provider. <a href="/affiliate-disclosure" className="underline">Affiliate disclosure</a>.</p>
 </div></>;
}
