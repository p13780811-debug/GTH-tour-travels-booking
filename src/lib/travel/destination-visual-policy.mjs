// Pure, deterministic policy shared by server rendering and offline tests.
export function selectSightCards(rows, city, country, verifiedImages) {
 const seenImages=new Set(),seenTitles=new Set(),out=[];
 const key=v=>typeof v==="string"?v.normalize("NFKC").trim().toLowerCase():"";
 for(const row of rows){
  if(!row||key(row.city)!==key(city)||key(row.country)!==key(country)||!key(row.title)||!verifiedImages.has(row.image)||seenImages.has(row.image)||seenTitles.has(key(row.title)))continue;
  seenImages.add(row.image);seenTitles.add(key(row.title));out.push(row);
  if(out.length===8)break;
 }
 return out;
}
export function experienceRegion(code){
 return ["TH","SG","MY","ID","VN","PH","JP","KR","HK","TW","IN","AE"].includes(code)?"asia":"global";
}
