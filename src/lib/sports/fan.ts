export function savedVenues(raw:string|null, allowed:readonly string[]) {
  if (!raw || raw.length>4096) return [];
  try {
    const parsed:unknown=JSON.parse(raw);
    return Array.isArray(parsed)?allowed.filter(slug=>parsed.includes(slug)):[];
  } catch {return [];}
}

function fold(line:string) {
  const encoder=new TextEncoder();
  let result="", bytes=0;
  for(const char of line){
    const size=encoder.encode(char).length;
    if(bytes+size>75){result+="\r\n ";bytes=1;}
    result+=char;
    bytes+=size;
  }
  return result;
}

export function matchReminder(slug:string,title:string,start:string,url:string,now:Date){
  const day=/^\d{4}-\d{2}-\d{2}$/.test(start);
  const date=new Date(start);
  if(!Number.isFinite(date.getTime()) || (day?date.toISOString().slice(0,10)!==start||start<now.toISOString().slice(0,10):date<=now)) return null;
  const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  const summary=title.replace(/[\r\n]+/g," ").replace(/[\\,;]/g,"\\$&");
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//GTH PRO//Sports//EN","BEGIN:VEVENT",
    "UID:"+slug+"@gthproglobal.com","DTSTAMP:"+stamp(now),
    day?"DTSTART;VALUE=DATE:"+start.replaceAll("-",""):"DTSTART:"+stamp(date),
    "SUMMARY:"+summary+(day?" (check start time)":""),"URL:"+url,
    "DESCRIPTION:Check the latest schedule before travelling. "+url,
    "END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
}
