import {cleanHotelDestination,resolveHotelRoute,type HotelRouteIntent,type HotelRouteResolution} from "./hotel-routing";

/** Public destination identifiers. First four preserve the existing reviewed baseline.
 * Additional records transcribed from owner-provided hosted booking results.
 * No rates, dates, credentials or room availability are stored here. Area IDs such
 * as Goa, Bali and Maldives are not interchangeable with their constituent cities.
 */
export const HOTEL_DESTINATIONS = [
  ["Mumbai","IN","ChIJwe1EZjDG5zsRaYxkjY_tpF0"],
  ["London","GB","ChIJdd4hrwug2EcRmSrV3Vo6llI"],
  ["Tokyo","JP","ChIJ51cu8IcbXWARiRtXIothAS4"],
  ["Melbourne","AU","ChIJ90260rVG1moRkM2MIXVWBAQ"],
  ["Kolkata","IN","ChIJZ_YISduC-DkRvCxsj-Yw40M"],
  ["Delhi","IN","ChIJLbZ-NFv9DDkRQJY4FbcFcgM"],
  ["Goa","IN","ChIJQbc2YxC6vzsRkkDzYv-H-Oo"],
  ["Dubai","AE","ChIJRcbZaklDXz4RYlEphFBu5r0"],
  ["Singapore","SG","ChIJdZOLiiMR2jERxPWrUs9peIg"],
  ["Bangkok","TH","ChIJ82ENKDJgHTERIEjiXbIAAQE"],
  ["Rotherham","GB","ChIJJ0AV2EEKeUgRAdZzBt6rT10"],
  ["Paris","FR","ChIJD7fiBh9u5kcRYJSMaMOCCwQ"],
  ["Amsterdam","NL","ChIJVXealLU_xkcRja_At0z9AGY"],
  ["New York","US","ChIJOwg_06VPwokRYv534QaPC8g"],
  ["Istanbul","TR","ChIJawhoAASnyhQR0LABvJj-zOE"],
  ["Hong Kong","HK","ChIJD5gyo-3iAzQRfMnq27qzivA"],
  ["Doha","QA","ChIJf-jc_zTFRT4RsdTPeJ8x2UQ"],
  ["Sydney","AU","ChIJP3Sa8ziYEmsRUKgyFmh9AQM"],
  ["Kuala Lumpur","MY","ChIJ0-cIvSo2zDERmWzYQPUfLiM"],
  ["Rotterdam","NL","ChIJfcRUX2C3xUcRhUtelay7KVI"],
  ["Bengaluru","IN","ChIJbU60yXAWrjsR4E9-UejD3_g"],
  ["Pune","IN","ChIJARFGZy6_wjsRQ-Oenb9DjYI"],
  ["Chennai","IN","ChIJYTN9T-plUjoRM9RjaAunYW4"],
  ["Hyderabad","IN","ChIJx9Lr6tqZyzsRwvu6koO3k64"],
  ["Ahmedabad","IN","ChIJSdRbuoqEXjkRFmVPYRHdzk8"],
  ["Jaipur","IN","ChIJgeJXTN9KbDkRCS7yDDrG4Qw"],
  ["Digha","IN","ChIJTahUxEbNHDoRWRygemi5ZtE"],
  ["Kochi","IN","ChIJv8a-SlENCDsRkkGEpcqC1Qs"],
  ["Phuket","TH","ChIJT1JixOIxUDARIbo9BoWayuk"],
  ["Bali","ID","ChIJoQ8Q6NNB0S0RkOYkS7EPkSQ"],
  ["Maldives","MV","ChIJvXv7qr-ZtSQRiWKVgeEJRUE"],
  ["Abu Dhabi","AE","ChIJufI-cg9EXj4RCBGXQZMuzMc"],
  ["Rome","IT","ChIJu46S-ZZhLxMROG5lkwZ3D7k"],
  ["Barcelona","ES","ChIJ5TCOcRaYpBIRCmZHTz37sEQ"],
  ["Auckland","NZ","ChIJ--acWvtHDW0RF5miQ2HvAAU"],
  ["Cape Town","ZA","ChIJ1-4miA9QzB0Rh6ooKPzhf2g"],
  // Owner-supplied White Label destination links, 2026-12-18.
  ["Darjeeling","IN","ChIJuwH1TGUu5DkRKnDUeVlVdUE"],
  ["Agra","IN","ChIJ2UEvfIUNdDkRQjtSqTjvSng"],
  ["Manali","IN","ChIJP9A_FgiHBDkRzXZQvg6oKYE"],
  ["Shimla","IN","ChIJZ25d4-N4BTkRt1Sf__Z_fh8"],
  ["Munnar","IN","ChIJbZoJTXmZBzsRDH48VeVQMgY"],
  ["Ooty","IN","ChIJjdfztYS9qDsRQj8-yRTbmxc"],
  ["Srinagar","IN","ChIJ78XjhlaF4TgRxgXjwXxLJGY"],
  ["Kovalam","IN","ChIJZewZCgmlBTsRrGK3wFsxf7Y"],
  ["Andaman and Nicobar Islands","IN","ChIJ8w9lKw-gZDARLMv8SFYFgM4"],
  ["Lakshadweep","IN","ChIJPZfkymXNnzsRqukshBZ0vRc"],
  ["Colombo","LK","ChIJA3B6D9FT4joRjYPTMk0uCzI"],
  ["Accra","GH","ChIJc6e3soSQ3w8R0y0OZdhO0b4"],
  ["Tbilisi","GE","ChIJa2JP5tcMREARo25X4u2E0GE"],
  ["Bratislava","SK","ChIJl2HKCjaJbEcRaEOI_YKbH2M"],
] as const;
const aliases:Readonly<Record<string,string>>={bangalore:"bengaluru",bombay:"mumbai",calcutta:"kolkata",cochin:"kochi"};
function destinationKey(value:string){const key=value.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();return Object.hasOwn(aliases,key)?aliases[key]:key;}
export function findHotelDestination(city?:string,country?:string,placeId?:string){
 return HOTEL_DESTINATIONS.find(([name,code,id])=>(city===undefined||name.toLowerCase()===destinationKey(city))&&(country===undefined||country===code)&&(placeId===undefined||placeId===id));
}

/** Offline saved-destination fallback only. Delegate stay/guest validation to
 * the existing protected resolver. Never resolve unknown supplier Place IDs. */
export function resolveReviewedHotelRoute(intent:HotelRouteIntent,now=new Date()):HotelRouteResolution {
 if(intent.hotelId!==undefined)return resolveHotelRoute(intent,now);
 const destination=cleanHotelDestination(intent.destination);
 const matched=destination||intent.placeId?findHotelDestination(destination??undefined,intent.countryCode,intent.placeId):undefined;
 if(intent.placeId!==undefined&&!matched)return {status:"invalid",kind:"city"};
 if(!matched)return resolveHotelRoute(intent,now);
 const validated=resolveHotelRoute({...intent,destination:matched[0],countryCode:matched[1],placeId:undefined},now);
 if(validated.status==="invalid")return validated;
 const target=new URL(validated.url);
 target.pathname="/hotels";
 target.searchParams.set("placeId",matched[2]);
 target.searchParams.set("name",matched[0]);
 return {status:"ready",kind:"city",url:target.href,destination:matched[0],datesDefaulted:validated.datesDefaulted};
}
