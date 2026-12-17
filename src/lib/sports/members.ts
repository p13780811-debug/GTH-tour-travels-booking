import "server-only";
import type {PublicMatch} from "./hub";

export function entitled(metadata:unknown, now=Date.now()){
  if(!metadata || typeof metadata!=="object" || !Object.hasOwn(metadata,"sports_vip_until"))return false;
  const until=(metadata as Record<string,unknown>).sports_vip_until;
  return typeof until==="number" && Number.isSafeInteger(until) && until<=253402300799 && until>Math.floor(now/1000);
}

// Accept only private group request links. Group administrators must approve requests.
export function alertChannels(telegram?:string,whatsapp?:string){
  const channels=[];
  if(telegram && /^https:\/\/t\.me\/\+[A-Za-z0-9_-]{12,64}$/.test(telegram))channels.push({name:"Telegram",href:telegram});
  if(whatsapp && /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]{12,64}$/.test(whatsapp))channels.push({name:"WhatsApp",href:whatsapp});
  return channels;
}

export function matchBrief(m:PublicMatch){
  const notes=[m.title];
  if(m.status==="upcoming" && m.insight && !m.oddsStale && m.oddsUpdatedAt!==null){
    const [first,second]=[...m.insight.outcomes].sort((a,b)=>b.probability-a.probability);
    if(first && second){
      const gap=(first.probability-second.probability)*100;
      notes.push(gap<0.1?"The top two market estimates are effectively level.":
        first.name+" leads "+second.name+" by "+gap.toFixed(1)+" percentage points in the saved market estimates.");
      notes.push(m.insight.books===1?"Only one complete market is available. There is no independent comparison.":
        "Based on "+m.insight.books+" complete markets. The spread reflects prices, not a forecast of the winning margin.");
    }
  }
  if(m.status==="upcoming"){
    if(m.group==="cricket")notes.push("Check the toss and confirmed XI before assessing the chase. A change of opening pair can alter the powerplay.");
    if(m.group==="football")notes.push("Compare the starting full-backs with the opposing wingers. Changes on either flank can shift the press.");
    if(m.group==="tennis")notes.push("Check the court assignment and preceding match. A long previous session can push back first serve.");
    if(m.dateOnly)notes.push("Only the date is confirmed. Check the organizer’s start time before arranging pickup.");
  }else if(m.scores.length===2){
    notes.push("Recorded score: "+m.scores.map(s=>s.name+" "+s.score).join(" · ")+(m.scoreStale?" (older snapshot)":""));
  }
  if(m.links.venue)notes.push("For "+m.links.venue+", confirm the entrance printed on your ticket and choose a return pickup outside the exit crowd.");
  return notes;
}
