"use client";
import {TransportPromos,TransportSights} from "./TransportDiscovery";
import {useRef,useState} from "react";
import {ArrowRight,BusFront,CarFront,ChevronLeft,ChevronRight,Globe2,Plane,Route,Ship,Ticket,TrainFront} from "lucide-react";
import dynamic from "next/dynamic";
import GTHTransportSearchWidget from "./GTHTransportSearchWidget";
import {railPasses,railPassBookingHref,railPassHandoffHref,type RailPassId} from "@/lib/travel/transport-console-data";
const CarSearch=dynamic(()=>import("./TravelpayoutsCarWidget"),{ssr:false});
const TransferSearch=dynamic(()=>import("./TransferProviderWidgets"),{ssr:false});
import ConnectedGroundSearch from "./ConnectedGroundSearch";
import {transportBookingHref,type JourneyContext,type MarketplaceMode,type TransportBookingService} from "@/lib/travel/transport-marketplace-context";
import {CURRENCIES} from "@/lib/router/deepLinkFactory";
type Card={title:string;description:string;photo:string;service:TransportBookingService;to?:string;from?:string;region?:string;passId?:RailPassId};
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
const railMarkets=[["India · exact stations",""],["Worldwide rail","worldwide"]] as const;
const route=(title:string,photo:string,service:TransportBookingService,from?:string,to?:string,region?:string):Card=>({title,photo,service,description:"Explore journey options · confirm live availability",from,to,region});
const passPhotos:Record<RailPassId,string>={japan:city("tokyo"),eurail:city("vienna"),swiss:city("zurich"),korail:city("seoul")};
const featured:Record<string,Card[]>={
 train:[route("Mumbai → Pune",city("pune"),"train","Mumbai, IN","Pune, IN"),route("Tokyo → Kyoto",city("tokyo"),"train","Tokyo, JP","Kyoto, JP","worldwide"),route("London → Edinburgh",city("edinburgh"),"train","London, GB","Edinburgh, GB","worldwide"),route("Seoul → Busan",city("seoul"),"train","Seoul, KR","Busan, KR","worldwide"),route("Delhi → Jaipur",city("jaipur"),"train","Delhi, IN","Jaipur, IN")],
 bus:[route("Mumbai → Pune",city("pune"),"bus","Mumbai, IN","Pune, IN"),route("Delhi → Jaipur",city("jaipur"),"bus","Delhi, IN","Jaipur, IN"),route("Kolkata → Digha",city("digha"),"bus","Kolkata, IN","Digha, IN"),route("Bangkok → Chiang Mai",city("bangkok"),"bus","Bangkok, TH","Chiang Mai, TH"),route("Singapore → Kuala Lumpur",city("kuala-lumpur"),"bus","Singapore, SG","Kuala Lumpur, MY")],
 cars:[route("Dubai self-drive",city("dubai"),"qeeq",undefined,"Dubai, AE"),route("Goa car rental",city("goa"),"qeeq",undefined,"Goa, IN"),route("Bali road trip",city("bali"),"localrent",undefined,"Bali, ID"),route("Cape Town road trip",city("cape-town"),"qeeq",undefined,"Cape Town, ZA"),route("London car rental",city("london"),"qeeq",undefined,"London, GB")],
 transfer:[route("Dubai airport pickup",city("dubai"),"kiwitaxi",undefined,"Dubai, AE"),route("Singapore airport transfer",city("singapore"),"intui",undefined,"Singapore, SG"),route("Bangkok private ride",city("bangkok"),"quick-transfer",undefined,"Bangkok, TH"),route("Mumbai airport pickup",city("mumbai"),"transfer",undefined,"Mumbai, IN"),route("Paris airport transfer",city("paris"),"intui",undefined,"Paris, FR")],
 "airport-bus":[route("Tokyo airport rail",city("tokyo"),"airport-train",undefined,"Tokyo, JP"),route("London airport coach",city("london"),"airport-bus",undefined,"London, GB"),route("Singapore airport connections",city("singapore"),"airport-bus",undefined,"Singapore, SG"),route("Mumbai airport connections",city("mumbai"),"airport-bus",undefined,"Mumbai, IN"),route("Seoul airport rail",city("seoul"),"airport-train",undefined,"Seoul, KR")],
 pass:railPasses.map(pass=>({...route(pass.name,passPhotos[pass.id],"pass"),passId:pass.id,description:pass.region+" · confirm live availability"})),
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
 const scroll=(direction:number)=>{
  const node=row.current;if(!node)return;
  const gap=Number.parseFloat(window.getComputedStyle(node).columnGap)||0;
  node.scrollBy({left:direction*(node.clientWidth+gap),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
 };
 return <section className="w-full min-w-0 max-w-full" aria-label={title} data-transport-rail="true"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold sm:text-xl">{title}</h2><div className={"shrink-0 gap-1 "+(cards.length>4?"flex":cards.length>2?"flex lg:hidden":cards.length>1?"flex sm:hidden":"hidden")}><button type="button" className="gth-btn grid size-10 place-items-center rounded-full" aria-label={"Previous "+title} onClick={()=>scroll(-1)}><ChevronLeft size={18}/></button><button type="button" className="gth-btn grid size-10 place-items-center rounded-full" aria-label={"Next "+title} onClick={()=>scroll(1)}><ChevronRight size={18}/></button></div></div>
 <div ref={row} tabIndex={0} className="flex w-full min-w-0 max-w-full snap-x snap-mandatory gap-3 overflow-x-auto scrollbar-hide overscroll-x-contain pb-3" aria-label={title+" cards"}>{cards.map(card=><a key={card.title} href={href(card)} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 shrink-0 basis-full snap-start flex-col overflow-hidden sm:basis-[calc((100%_-_0.75rem)/2)] lg:basis-[calc((100%_-_2.25rem)/4)] rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gold)]">{card.photo?<img src={card.photo} alt="Representative travel photograph" loading="lazy" className="aspect-[16/10] w-full object-cover"/>:<div className="flex aspect-[16/10] items-center justify-center bg-[var(--bg)]"><Route size={32} aria-hidden="true"/></div>}<div className="flex flex-1 flex-col p-4"><h3 className="text-base font-semibold">{card.title}</h3><p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{card.description}</p><span className="mt-auto inline-flex min-h-11 items-center gap-1 pt-2 text-sm font-semibold">Explore <ArrowRight size={13}/></span></div></a>)}</div></section>;
}
export default function TransportMarketplaceLanding({initialJourney,initialMode,today,latest}:{initialJourney:JourneyContext;initialMode:MarketplaceMode;today:string;latest:string}){
 const [selected,setSelected]=useState<TransportBookingService>(initialMode==="kiwi"?"flight":initialMode),[journey,setJourney]=useState(initialJourney),[railRegion,setRailRegion]=useState(initialMode==="train"&&initialJourney.from&&!initialJourney.from.startsWith("IN-")?"worldwide":""),[market,setMarket]=useState(initialMode==="train"&&initialJourney.from&&!initialJourney.from.startsWith("IN-")?1:0);
 const [resetVersion,setResetVersion]=useState(0);
 const active=categories.find(c=>c.id===selected)??categories[0];
 const ground=selected==="train"||selected==="bus"||selected==="ferry";
 const change=(key:keyof JourneyContext,value:string)=>setJourney(old=>({...old,[key]:value}));
 const href=(card:Card)=>card.passId?railPassBookingHref(card.passId):transportBookingHref(card.service,{...journey,...(card.from?{from:card.from}:{}),...(card.to?{to:card.to}:{})},card.region??railRegion);
 const modeOffers=offers.filter(card=>selected==="cars"?["qeeq","localrent"].includes(card.service):selected==="transfer"?["kiwitaxi","intui","quick-transfer"].includes(card.service):selected==="flight"?card.service==="kiwi":selected==="train"?card.service==="pass":card.service===selected);
 const related=offers.filter(card=>!modeOffers.includes(card));
 const used=new Set<string>([active.photo]);
 const unique=(cards:Card[])=>cards.map(card=>{if(used.has(card.photo))return {...card,photo:""};used.add(card.photo);return card;});
 const popular=unique(featured[selected]??featured.train);
 const bookingOptions=unique(modeOffers);
 const other=unique(categories.filter(c=>c.id!==selected).map(c=>({title:c.label,description:"Open dedicated search in a new tab",photo:c.photo,service:c.id})));
 const relatedUnique=unique(related);
 return <>
 <header data-transport-hero={active.id} className="relative isolate min-w-0 overflow-hidden"><img src={active.photo} alt={active.label+" representative photograph"} fetchPriority="high" className="h-64 w-full object-cover sm:h-80 lg:h-96"/><div className="absolute inset-x-0 bottom-10 mx-auto w-full max-w-7xl px-4 sm:px-6"><div className="w-fit max-w-full rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 p-4 text-[var(--text)]"><div className="flex flex-wrap items-center gap-3"><h1 className="text-4xl font-bold sm:text-5xl">Transport</h1><span className="gth-glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs"><Globe2 size={15}/>Around the world</span></div><p className="mt-2 text-sm text-[var(--text-soft)]">Plan your journey by air, land and sea.</p></div></div></header>
 <div className="relative mx-auto -mt-6 w-full max-w-7xl min-w-0 space-y-8 px-4 pb-12 sm:px-6 lg:space-y-10">
 <section id="transport-workspace" className="scroll-mt-24 min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-sm max-md:shadow-none max-md:rounded-none max-md:border-0" aria-label="Transport search">
 <nav aria-label="Choose transport service" className="grid min-w-0 grid-cols-2 gap-2 rounded-t-2xl p-2 sm:grid-cols-3 lg:grid-cols-5">
 {categories.map(({id,label,Icon})=><button type="button" key={id} onClick={()=>{if(selected!==id){setSelected(id);setMarket(0);setRailRegion("");setJourney(old=>({...old,...(selected==="train"||id==="train"?{from:"",to:""}:{})}));}}} aria-pressed={selected===id} className={(selected===id?"gth-btn-gold ring-2 ring-[var(--gold)] ring-offset-2 ring-offset-[var(--card)]":"border border-[var(--border)] bg-[var(--card)] text-[var(--text)]")+" inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-center text-xs font-semibold"}><Icon size={18}/>{label}{selected===id&&<span aria-hidden="true">✓</span>}</button>)}
 </nav>
 <div className="min-w-0 border-t border-[var(--border)] p-4 max-md:px-0">
 {selected==="train"&&<div role="group" aria-label="Rail search region" className="mb-4 flex min-w-0 gap-2 overflow-x-auto scrollbar-hide pb-2">{railMarkets.map(([label,value],index)=><button type="button" key={label} aria-pressed={market===index} onClick={()=>{setMarket(index);if(railRegion!==value){setRailRegion(value);setJourney(old=>({...old,from:"",to:""}));}}} className={(market===index?"gth-btn-gold ring-2 ring-[var(--gold)]":"border border-[var(--border)] bg-[var(--card)] text-[var(--text)]")+" min-h-10 shrink-0 whitespace-nowrap rounded-full px-3 text-xs"}>{label}</button>)}</div>}
 {ground?<ConnectedGroundSearch key={selected+":"+railRegion+":"+resetVersion} mode={selected} journey={journey} onChange={change} worldwide={railRegion==="worldwide"} today={today} latest={latest}/>
 :selected==="cars"?<CarSearch key="cars" dedicated/>
 :selected==="transfer"?<TransferSearch key="transfer" dedicated/>
 :selected==="flight"?<GTHTransportSearchWidget mode="flight" flightOnly/>
 :selected==="pass"?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{railPasses.map(pass=><a key={pass.id} href={railPassHandoffHref(pass.id)} target="_blank" rel="noopener noreferrer sponsored" className="rounded-xl border border-[var(--border)] p-4"><strong>{pass.name}</strong><p className="mt-2 text-xs text-[var(--text-soft)]">{pass.note}</p><span className="mt-3 block text-sm font-semibold underline">Check pass options</span></a>)}</div>
 :selected==="cruise"?<form action="/cruises#cruise-options" method="GET" className="grid items-end gap-3 sm:grid-cols-[1fr_auto]"><label className="text-sm font-semibold">Destination or cruise name<input name="destination" required maxLength={80} value={journey.to} onChange={e=>change("to",e.target.value)} className={field}/></label><button type="submit" className={action}>Find cruises <ArrowRight size={16}/></button></form>
 :<div className="space-y-3"><h3 className="font-semibold">Airport connections</h3><p className="text-sm text-[var(--text-soft)]">Explore airport services or select the exact rail station or bus terminal for your journey.</p><div className="flex flex-wrap gap-2"><a className={action} href={transportBookingHref("airport-train",journey,"worldwide")}>Airport rail search</a><a className="gth-btn min-h-12 inline-flex items-center px-4" href={transportBookingHref("airport-bus",journey)}>Airport bus search</a><a className="gth-btn min-h-12 inline-flex items-center px-4" href="/travel/airports">Airport explorer</a></div></div>}
 {ground&&<div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-soft)]"><label>Currency <select aria-label="Currency preference" className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-2" value={journey.currency} onChange={e=>change("currency",e.target.value)}><option value="">Provider default</option>{CURRENCIES.map(code=><option key={code}>{code}</option>)}</select></label><span>Search once. Reviewed routes open their booking site; live seats and fares remain supplier-owned.</span><button type="button" className="underline" onClick={()=>{setJourney(initialJourney);setResetVersion(v=>v+1);}}>Reset journey</button></div>}
 </div></section>
 <TransportPromos mode={active.id} exclude={Array.from(used)}/>
 <div className="grid w-full min-w-0 grid-cols-1 gap-5"><Rail title={active.label+" · Popular journeys (inspiration)"} cards={popular} href={href}/><Rail title="Featured booking options" cards={bookingOptions} href={href}/><Rail title="Other transport services (inspiration)" cards={relatedUnique} href={href}/></div>
 <TransportSights exclude={Array.from(used)} mode={active.id}/>
 <Rail title="Explore other transport options" cards={other} href={href}/>
 <p className="text-xs text-[var(--text-soft)]"><span data-nosnippet="">Photographs are representative editorial imagery, not supplier inventory. Verify availability and final fares with the booking provider. <a href="/affiliate-disclosure" className="underline">Affiliate disclosure</a>.</span></p>
 </div></>;
}
