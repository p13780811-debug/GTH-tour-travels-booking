export type TerminalMode="bus"|"ferry";
export type TransportTerminal={id:string;mode:TerminalMode;city:string;country:string;name:string;partnerPlace:string};
const verified:readonly TransportTerminal[]=[
 {id:"mumbai-dadar",mode:"bus",city:"Mumbai",country:"IN",name:"Mumbai Dadar",partnerPlace:"Mumbai Dadar"},
 {id:"pune-jn",mode:"bus",city:"Pune",country:"IN",name:"Pune Junction stop",partnerPlace:"Pune Jn"},
 {id:"phuket-bus-2",mode:"bus",city:"Phuket",country:"TH",name:"Phuket Bus Terminal 2",partnerPlace:"Phuket Bus Terminal 2"},
 {id:"krabi-bus",mode:"bus",city:"Krabi",country:"TH",name:"Krabi Bus Terminal",partnerPlace:"Krabi Bus Terminal"},
 {id:"bangkok-mochit",mode:"bus",city:"Bangkok",country:"TH",name:"Mochit, Bangkok",partnerPlace:"Mochit"},
 {id:"chiangmai-bus-3",mode:"bus",city:"Chiang Mai",country:"TH",name:"Chiang Mai Bus Terminal 3",partnerPlace:"Chiang Mai Bus Terminal 3"},
 {id:"pattaya-north",mode:"bus",city:"Pattaya",country:"TH",name:"North Pattaya Bus Station",partnerPlace:"North Pattaya Bus Station"},
 {id:"bangkok-ekkamai",mode:"bus",city:"Bangkok",country:"TH",name:"Ekkamai Bus Terminal",partnerPlace:"Ekkamai Bus Terminal"},
 {id:"mumbai-ferry-wharf",mode:"ferry",city:"Mumbai",country:"IN",name:"Bhaucha Dhakka (Ferry Wharf, Mazgaon)",partnerPlace:"Bhaucha Dhakka"},
 {id:"mandwa-jetty",mode:"ferry",city:"Mandwa",country:"IN",name:"Mandwa Jetty",partnerPlace:"Mandwa Jetty"},
 {id:"rassada",mode:"ferry",city:"Phuket",country:"TH",name:"Rassada Pier",partnerPlace:"Rassada Pier"},
 {id:"ton-sai-phi-phi",mode:"ferry",city:"Koh Phi Phi",country:"TH",name:"Ton Sai Pier, Koh Phi Phi",partnerPlace:"Ton Sai Pier Koh Phi Phi"},
];
const terminalPairs=new Set([
 "bus:mumbai-dadar:pune-jn",
 "bus:phuket-bus-2:krabi-bus","bus:krabi-bus:phuket-bus-2",
 "bus:bangkok-mochit:chiangmai-bus-3",
 "bus:pattaya-north:bangkok-ekkamai",
 "ferry:rassada:ton-sai-phi-phi","ferry:ton-sai-phi-phi:rassada",
]);
export function isTerminalMode(mode:string):mode is TerminalMode{return mode==="bus"||mode==="ferry";}
export function transportTerminals(mode:TerminalMode,place:string){
 const input=place.normalize("NFKC").trim().replace(/\s+/g," ");
 const match=/^([\p{L}\p{M} .’'-]{2,74})(?:,\s*([A-Za-z]{2}))?$/u.exec(input);
 if(!match)return [];
 const name=match[1].toLowerCase(), country=match[2]?.toUpperCase();
 return verified.filter(t=>t.mode===mode&&t.city.toLowerCase()===name&&(!country||country===t.country));
}
export function terminalSearchHref({mode,fromCity,toCity,fromTerminal,toTerminal,date,people}:{
 mode:TerminalMode; fromCity:string;toCity:string;fromTerminal:string;toTerminal:string;date:string;people:number;
},now=new Date()){
 const from=transportTerminals(mode,fromCity).find(t=>t.id===fromTerminal);
 const to=transportTerminals(mode,toCity).find(t=>t.id===toTerminal);
 const d=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+"T00:00:00Z"):NaN;
 const today=Date.parse(now.toISOString().slice(0,10)+"T00:00:00Z");
 if(!from||!to||!terminalPairs.has(mode+":"+from.id+":"+to.id)||!Number.isFinite(d)||d<today||
  d>today+399*86_400_000||new Date(d).toISOString().slice(0,10)!==date||
  !Number.isInteger(people)||people<1||people>8)return null;
 return "/go/transport/search?"+new URLSearchParams({mode,from:from.partnerPlace,to:to.partnerPlace,date,people:String(people)});
}

/** The exact terminal-pair allowlist also governs old direct terminal links. */
export function reviewedTerminalPair(mode:TerminalMode,from:string,to:string,date:string,people:number,now=new Date()){
 const a=verified.find(t=>t.mode===mode&&t.partnerPlace.toLowerCase()===from.trim().toLowerCase());
 const b=verified.find(t=>t.mode===mode&&t.partnerPlace.toLowerCase()===to.trim().toLowerCase());
 if(!a||!b)return null;
 const href=terminalSearchHref({mode,fromCity:a.city+", "+a.country,toCity:b.city+", "+b.country,fromTerminal:a.id,toTerminal:b.id,date,people},now);
 return href?{from:a,to:b,href}:null;
}

/** City handoffs stay city-scoped. A station code is a lookup key, not a partner ID. */
const railCities=[
 ["PAD","London Paddington","London"],["KGX","London Kings Cross","London"],
 ["MAN","Manchester Piccadilly","Manchester"],["EDB","Edinburgh Waverley","Edinburgh"],
 ["BHM","Birmingham New Street","Birmingham"],["GLC","Glasgow Central","Glasgow"]
] as const;
export function stopHints(mode:string,raw:string){
 const q=raw.normalize("NFKC").trim().toLowerCase();
 if(q.length<2||q.length>70)return [];
 if(mode==="train")return railCities.filter(row=>row.some(term=>term.toLowerCase().startsWith(q)))
  .map(([code,name,city])=>({label:code+" — "+name,value:city+", GB",terminal:""}));
 return verified.filter(stop=>stop.mode===mode&&[stop.city,stop.name,stop.partnerPlace].some(term=>term.toLowerCase().includes(q)))
  .map(stop=>({label:stop.name+" · "+stop.city,value:stop.city+", "+stop.country,terminal:stop.id}));
}
