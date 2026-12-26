import type { Match, Sport } from "./core";

type RecordLine = [name:string, wins:number, losses:number, draws:number, source:string];
const icc="https://images.icc-cricket.com/image/upload/prd/emvbvxl1caegcq6fnunn.pdf#page=32";
const epl="https://www.premierleague.com/en/tables/premier-league/2025-26";
const wta="https://www.wtatennis.com/players/";
export type Pool=Sport|"atp";
const atp="https://www.world.tennis/media/15706/2026-australian-open-mens-tournament-preview.pdf#page=14";
export const seasons:Record<Pool,string>={
  cricket:"World Test Championship · 2023–25 league stage",
  football:"Premier League · 2025/26",
  atp:"Men’s singles · ATP 2025",
  tennis:"Women's singles · WTA 2026"
};
// Completed competition snapshots, never inferred from a market or venue.
export const records:Record<Pool,RecordLine[]>={
  atp:[
    ["Carlos Alcaraz",71,9,0,atp],["Jannik Sinner",58,6,0,atp],["Alexander Zverev",57,25,0,atp],
    ["Alex de Minaur",56,24,0,atp],["Taylor Fritz",53,23,0,atp],["Lorenzo Musetti",45,22,0,atp],
    ["Alejandro Davidovich Fokina",44,26,0,atp],["Daniil Medvedev",41,23,0,atp]
  ],
  cricket:[
    ["Australia",13,4,2,icc],["England",11,10,1,icc],["India",9,8,2,icc],
    ["New Zealand",7,7,0,icc],["South Africa",8,3,1,icc],["Sri Lanka",5,8,0,icc],
    ["Bangladesh",4,8,0,icc],["West Indies",3,8,2,icc],["Pakistan",5,9,0,icc]
  ],
  football:[
    ["Manchester City",23,6,9,epl],["Arsenal",26,5,7,epl],["Manchester United",20,7,11,epl],
    ["Aston Villa",19,11,8,epl],["Liverpool",17,12,9,epl],["AFC Bournemouth",13,7,18,epl]
  ],
  tennis:[
    ["Maja Chwalinska",39,17,0,wta+"325639/maja-chwalinska/"],
    ["Belinda Bencic",28,14,0,wta+"319001/Belinda-Bencic"],
    ["Donna Vekic",27,23,0,wta+"318516/donna-vekic"],
    ["Yulia Putintseva",32,24,0,wta+"317683/-yulia-putintseva-/stats"],
    ["Aryna Sabalenka",48,13,0,wta+"320760/aryna-sabalenka/stats"],
    ["Iga Swiatek",42,16,0,wta+"326408/igaswiatek/stats"]
  ]
};

export function estimate(sport:Pool,first:string,second:string){
  if(!Object.hasOwn(records,sport))return null;
  const a=records[sport].find(row=>row[0]===first);
  const b=records[sport].find(row=>row[0]===second);
  if(!a||!b||a===b)return null;
  const draws=sport==="football"||sport==="cricket";
  const count=(r:RecordLine)=>r[1]+r[2]+r[3];
  if([a,b].some(r=>count(r)<10||(!draws&&r[3]!==0)||![r[1],r[2],r[3]].every(n=>Number.isSafeInteger(n)&&n>=0)))return null;
  // Equal weight per side. Add one observation to each possible outcome per record.
  const rate=(r:RecordLine,i:1|2|3)=>(r[i]+1)/(count(r)+(draws?3:2));
  const left=(rate(a,1)+rate(b,2))/2;
  const right=(rate(a,2)+rate(b,1))/2;
  const values=[{name:first,value:left},{name:second,value:right}];
  if(draws)values.push({name:"Draw",value:(rate(a,3)+rate(b,3))/2});
  const rows=values.map(({name,value})=>({name,percent:Math.floor(value*100),fraction:value*100%1}));
  const rest=100-rows.reduce((n,r)=>n+r.percent,0);
  for(const r of [...rows].sort((x,y)=>y.fraction-x.fraction||x.name.localeCompare(y.name,"en")).slice(0,rest))r.percent++;
  const ranked=[...rows].sort((x,y)=>y.percent-x.percent);
  return {sport,draws,season:seasons[sport],sides:[a,b],outcomes:rows.map(({name,percent})=>({name,percent})),
    leader:ranked[0].percent-ranked[1].percent<3?null:ranked[0].name};
}

const cup="https://www.unitedcup.com/en/scores/schedule?day=1";
const league="https://www.premierleague.com/en/news/4764482/fixture-amendments-for-premier-league-matches-in-january-and-early-february/";
export const reviewedOn="2026-12-26";
type Fixture=[Sport,string,string,string,string,string];
const calendar:Fixture[]=[
  ["tennis","vekic-putintseva","Donna Vekic","Yulia Putintseva","2027-01-01",cup],
  ["tennis","chwalinska-bencic","Maja Chwalinska","Belinda Bencic","2027-01-01",cup],
  ["cricket","sydney-test","Australia","New Zealand","2027-01-03T23:30:00Z","https://www.cricket.com.au/matches/CA%3A40187"],
  ["football","villa-man-utd","Aston Villa","Manchester United","2027-01-16T17:30:00Z",league],
  ["football","man-utd-liverpool","Manchester United","Liverpool","2027-01-24T16:30:00Z",league],
  ["football","man-city-arsenal","Manchester City","Arsenal","2027-01-31T16:30:00Z",league]
];
export function forecastSchedule(now:Date,archive=false):Match[]{
  if(now.getTime()<Date.parse(reviewedOn))return [];
  return calendar.flatMap(([group,key,home,away,start,sourceUrl])=>{
    const dateOnly=start.length===10;
    // Perth singles have no fixed start. Stop at midnight local time.
    const cutoff=Date.parse(dateOnly?start+"T00:00:00+08:00":start);
    const upcoming=now.getTime()<cutoff;
    if(!upcoming&&!archive)return [];
    return [{id:"reviewed-"+key+"-"+start.slice(0,10),group,home,away,start,dateOnly,sourceUrl,
      label:group==="football"?"Premier League":group==="cricket"?"Sydney Test":"United Cup · Perth",
      league:group==="football"?"soccer_epl":group==="cricket"?"cricket_test_match":null,
      title:home+" vs "+away,source:"reviewed",status:upcoming?"upcoming":"unknown",scores:[],scoreUpdatedAt:null,
      updatedAt:Date.parse(reviewedOn),oddsUpdatedAt:null,venueSlug:null,insight:null} satisfies Match];
  });
}

export function forecast(m:Match,now:Date){
  if(m.status!=="upcoming"||m.scores.length||now.getTime()<Date.parse(reviewedOn)||now.getTime()>=Date.parse("2027-06-01"))return null;
  const offset=m.label==="United Cup · Perth"?"+08:00":"+11:00";
  const start=Date.parse(m.dateOnly?m.start+"T00:00:00"+offset:m.start);
  if(!(start>now.getTime()))return null;
  if(m.group==="football"&&m.league==="soccer_epl")return estimate(m.group,m.home,m.away);
  if(m.group==="cricket"&&m.league==="cricket_test_match")return estimate(m.group,m.home,m.away);
  if(m.group==="tennis"&&m.league?.startsWith("tennis_atp_"))return estimate("atp",m.home,m.away);
  if(m.group==="tennis"&&(m.league?.startsWith("tennis_wta_")||(m.source==="reviewed"&&m.label==="United Cup · Perth")))return estimate(m.group,m.home,m.away);
  return null;
}
