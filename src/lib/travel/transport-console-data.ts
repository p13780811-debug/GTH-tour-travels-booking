export const transportModes = [
  ["train", "Trains"], ["bus", "Buses"], ["ferry", "Ferries"],
  ["transfer", "Transfers"], ["pass", "Rail Passes"],
] as const;

export type TransportConsoleMode = typeof transportModes[number][0];
export type JourneyMode = Exclude<TransportConsoleMode, "pass">;

export const transportRegions = ["India", "SE Asia", "Japan & Korea", "Europe & UK"] as const;
export type TransportRegion = typeof transportRegions[number];

type Route = {
  region: TransportRegion;
  from: string;
  to: string;
  mode: JourneyMode;
  minutes: number;
  fare: number;
  currency: string;
  source: string;
  premium?: boolean;
  direct: boolean;
};

export const transportRoutes: readonly Route[] = [
  {region:"India",from:"Mumbai",to:"Pune",mode:"train",minutes:235,fare:413,currency:"INR",direct:true,source:"https://12go.asia/en/train/mumbai/pune"},
  {region:"India",from:"Mumbai",to:"Pune",mode:"bus",minutes:215,fare:1946,currency:"INR",direct:true,source:"https://12go.asia/en/bus/mumbai/pune",premium:true},
  {region:"SE Asia",from:"Phuket",to:"Koh Phi Phi",mode:"ferry",minutes:120,fare:446,currency:"THB",direct:true,source:"https://12go.asia/en/ferry/phuket/koh-phi-phi"},
  {region:"SE Asia",from:"Bangkok",to:"Pattaya",mode:"transfer",minutes:85,fare:1208,currency:"THB",direct:true,source:"https://12go.asia/en/taxi/bangkok/pattaya",premium:true},
  {region:"Japan & Korea",from:"Tokyo",to:"Kyoto",mode:"train",minutes:132,fare:14120,currency:"JPY",direct:true,source:"https://12go.asia/en/train/tokyo/kyoto"},
  {region:"Japan & Korea",from:"Seoul",to:"Busan",mode:"train",minutes:150,fare:58520,currency:"KRW",direct:true,source:"https://12go.asia/en/train/seoul/busan"},
  {region:"Europe & UK",from:"London",to:"Edinburgh",mode:"train",minutes:301,fare:16,currency:"GBP",direct:true,source:"https://www.omio.co.uk/trains/london/edinburgh"},
  {region:"Europe & UK",from:"Paris",to:"Brussels",mode:"bus",minutes:235,fare:8,currency:"EUR",direct:true,source:"https://www.omio.com/buses/paris/brussels"},
];

export const railPasses = [
  {id:"japan",name:"Japan Rail Pass",region:"Japan",note:"Check eligible JR services, validity and train restrictions.",path:"/en-IN/activity/1420-7-day-whole-japan-rail-pass-jr-pass/"},
  {id:"eurail",name:"Eurail Global Pass",region:"Europe",note:"Compare travel days and check where reservations cost extra.",path:"/en-IN/activity/9868-eurail-global-rail-pass/"},
  {id:"swiss",name:"Swiss Travel Pass",region:"Switzerland",note:"Compare consecutive and flexible travel days across the Swiss network.",path:"/en-IN/activity/11366-swiss-travel-rail-pass/"},
  {id:"korail",name:"Korea Korail Pass",region:"South Korea",note:"Check eligibility, covered KTX services and seat reservations.",path:"/en-IN/activity/2847-korea-rail-pass-seoul/"},
] as const;

export type RailPassId = typeof railPasses[number]["id"];
export function getRailPass(value:unknown){
  return typeof value==="string"?railPasses.find(pass=>pass.id===value):undefined;
}
export function railPassBookingHref(id:RailPassId){
  return "/transport/book/pass?"+new URLSearchParams({pass:id});
}
export function railPassHandoffHref(id:RailPassId){
  return "/go/transport/reserve?"+new URLSearchParams({pass:id});
}

export const transportCityCountries: Readonly<Record<string,string>> = {
  mumbai:"IN",pune:"IN",delhi:"IN","new delhi":"IN",jaipur:"IN",agra:"IN",bengaluru:"IN",mysuru:"IN",chennai:"IN",kolkata:"IN",digha:"IN",goa:"IN",
  bangkok:"TH","chiang mai":"TH",phuket:"TH","koh phi phi":"TH",pattaya:"TH",
  hanoi:"VN",sapa:"VN","ho chi minh city":"VN",singapore:"SG","kuala lumpur":"MY",penang:"MY",
  tokyo:"JP",kyoto:"JP",osaka:"JP",seoul:"KR",busan:"KR",dubai:"AE",
  london:"GB",edinburgh:"GB",paris:"FR",brussels:"BE",rome:"IT",milan:"IT",zurich:"CH",berlin:"DE",amsterdam:"NL",
};
