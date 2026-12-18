export const categories = Object.freeze(["hotels","flights","trains","buses","ferries","cruises","transfers-cars","experiences","stadium-events"]);
export const networks = Object.freeze(["facebook","instagram"]);
const root = "https://www.gthproglobal.com";
const safeText = (v, max) => typeof v === "string" && v.trim() === v && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/u.test(v);
const timestamp = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v.replace("Z",".000Z");
function siteUrl(v, media=false) {
  try {
    const u=new URL(v);
    if(u.origin!==root || u.username || u.password || u.hash || u.search) return false;
    return media ? /^\/images\/marketing\/[a-z0-9][a-z0-9_-]{0,120}\.jpg$/.test(u.pathname) : /^\/(?:destinations|hotels|flights|trains|buses|ferries|cruises|cars|transfers|tours|experiences|activities|stadiums|events|travel|deals)(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(u.pathname);
  } catch { return false; }
}
export function validateManifest(input) {
  if(!Array.isArray(input)||input.length>1000) throw Error("Invalid campaign inventory");
  const ids=new Set(), assets=new Set(), captions=new Set();
  for(const p of input) {
    if(!p||typeof p!=="object"||!safeText(p.id,80)||!/^[a-z0-9][a-z0-9_-]+$/.test(p.id)||ids.has(p.id)||!categories.includes(p.category)||!safeText(p.partner,80)||!safeText(p.caption,1500)||!safeText(p.approvalReference,200)||!safeText(p.sourceReference,300)||p.socialReuseApproved!==true||p.affiliate!==true||!siteUrl(p.link)||!siteUrl(p.image,true)||!timestamp(p.publishAt)||!timestamp(p.expiresAt)||!timestamp(p.reviewedAt)||Date.parse(p.reviewedAt)>Date.parse(p.publishAt)||Date.parse(p.expiresAt)<=Date.parse(p.publishAt)||!Array.isArray(p.networks)||!p.networks.length||new Set(p.networks).size!==p.networks.length||p.networks.some(n=>!networks.includes(n))||assets.has(p.image)||captions.has(p.caption)) throw Error("Unapproved, duplicate or invalid campaign");
    ids.add(p.id); assets.add(p.image); captions.add(p.caption);
  }
  return input;
}
export function dayIST(ms) {return new Date(ms+330*60_000).toISOString().slice(0,10);}
export function dueCampaigns(input, now, network) {
  return validateManifest(input).filter(p=>p.networks.includes(network)&&Date.parse(p.reviewedAt)<=now&&Date.parse(p.publishAt)<=now&&now<Date.parse(p.expiresAt)&&dayIST(Date.parse(p.publishAt))===dayIST(now)&&now-Date.parse(p.publishAt)<=90*60_000).sort((a,b)=>a.publishAt.localeCompare(b.publishAt)||a.id.localeCompare(b.id));
}
export function cap(value) {
  if(value===undefined || value==="") return 3;
  if(!/^(?:[0-9]|10)$/.test(String(value))) throw Error("Invalid network cap");
  return Number(value);
}
export function captionFor(p, network) {
  return p.caption+"\n\n"+(network==="instagram"?"Explore on gthproglobal.com: ":"Explore: ")+p.link+"\nAffiliate disclosure: GTH PRO may earn a commission from qualifying bookings.";
}
