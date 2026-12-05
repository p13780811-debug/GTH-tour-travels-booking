export const MATCH_DAY_VENUES = {
  "wankhede-stadium": {
    airport: "Mumbai", transit: "Churchgate", metro: "Use the Aqua Line from the airport to Churchgate Metro when it fits your arrival. Check the last train before the event and arrange a return pickup if service ends too early.",
    source: "https://csmia-mumbai.adaniairports.com/en/airport-facilities/transport",
    options: {"BOM-T1": "Chhatrapati Shivaji Maharaj International Airport Terminal 1", "BOM-T2": "Chhatrapati Shivaji Maharaj International Airport Terminal 2"},
  },
  "eden-gardens": {
    airport: "Kolkata", transit: "Esplanade Metro Station, Kolkata", metro: "Use Esplanade as a central transit reference. Check the event notice for your gate, road closures and return options.",
    source: "https://www.aai.aero/en/airports/transport-details/kolkata/Taxi",
    options: {"CCU": "Netaji Subhas Chandra Bose International Airport"},
  },
  "wembley-stadium": {
    airport: "London", transit: "Wembley Park Station", metro: "Check event-specific advice and the last service from Wembley Park. Heathrow is one London airport; confirm the airport on your ticket.",
    source: "https://www.wembleystadium.com/plan-visit/getting-to-wembley",
    options: {"LHR": "Heathrow Airport", "LGW": "Gatwick Airport", "STN": "London Stansted Airport", "LTN": "London Luton Airport", "LCY": "London City Airport"},
  },
} as const;
export const matchDayConfig = (slug: string) => Object.hasOwn(MATCH_DAY_VENUES, slug)
  ? MATCH_DAY_VENUES[slug as keyof typeof MATCH_DAY_VENUES] : undefined;
const DAY = 86400000;
const fields = ["date","arrival","return","people","rooms","pickup"] as const;

export function venueToday(timeZone: string, now = new Date()) {
  const bits = new Intl.DateTimeFormat("en-CA", {timeZone, year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  return ["year","month","day"].map(type=>bits.find(p=>p.type===type)?.value).join("-");
}
function dateAt(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const time=Date.parse(value+"T00:00:00Z");
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value?time:NaN;
}
export function nextDay(value:string) {
  const time=dateAt(value);
  return Number.isFinite(time)?new Date(time+DAY).toISOString().slice(0,10):"";
}
export type MatchDayDraft = Record<(typeof fields)[number],string>;
export const emptyMatchDayDraft: MatchDayDraft = {date:"",arrival:"",return:"",people:"2",rooms:"1",pickup:""};
export function readMatchDayDraft(params: URLSearchParams): MatchDayDraft {
  if (fields.some(key=>params.getAll(key).length>1)) return {...emptyMatchDayDraft};
  return Object.fromEntries(fields.map(k=>[k,params.get(k)?.slice(0,24)??emptyMatchDayDraft[k]])) as MatchDayDraft;
}
export function resolveMatchDayPlan(input:MatchDayDraft, slug:string, today:string) {
  const config=matchDayConfig(slug);
  if (!config) return null;
  const dates=[input.arrival,input.date,input.return].map(dateAt), [start,match,end]=dates, min=dateAt(today);
  const people=Number(input.people),rooms=Number(input.rooms);
  const airports: Readonly<Record<string,string>> = config.options;
  if (dates.some(d=>!Number.isFinite(d)||d<min||d>min+365*DAY) || !Number.isFinite(min) ||
      start>match || match>end || end-start>30*DAY || !/^[1-8]$/.test(input.people) ||
      !/^[1-8]$/.test(input.rooms) || rooms>people || !Object.hasOwn(airports,input.pickup)) return null;
  return {input, people, rooms, airport:airports[input.pickup], hasStay:end>start};
}
export function matchDayHotelHref(city:string,country:string,plan:NonNullable<ReturnType<typeof resolveMatchDayPlan>>) {
  if (!plan.hasStay) return null;
  const {arrival,return:departure,people,rooms}=plan.input;
  return "/api/hotels/booking?"+new URLSearchParams({city,country,checkin:arrival,checkout:departure,adults:people,rooms,currency:country==="GB"?"GBP":"INR"});
}
export function matchDayTransferHref(from:string,to:string,date:string,people:number) {
  return "/transfers?"+new URLSearchParams({from,to,date,people:String(people)})+"#planned-transfer";
}
export function matchDayShareHref(slug:string,plan:NonNullable<ReturnType<typeof resolveMatchDayPlan>>) {
  return "/stadiums/"+encodeURIComponent(slug)+"?"+new URLSearchParams(plan.input)+"#match-day-plan";
}
export function matchDayDirections(from:string,to:string,mode:"walking"|"transit"|"driving") {
  const url = new URL("https://www.google.com/maps/dir/");
  url.search=new URLSearchParams({api:"1",origin:from,destination:to,travelmode:mode}).toString();
  return url.toString();
}
