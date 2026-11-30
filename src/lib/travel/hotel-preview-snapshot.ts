import type {HotelProfile} from "./nuitee-free-hotels";
/** Dated supplier metadata returned by the connected Nuitee data/hotels
 * Kolkata query on 2026-11-30. No room prices, availability or inferred IDs.
 * Temporary cache-only preview bridge; not a replacement for worldwide feeds.
 * Expires after seven days. Never extend expiry without an actual refresh. */
const CHECKED_AT=Date.parse("2026-11-30T00:00:00Z");
const MAX_AGE=7*86400000;
const records:readonly HotelProfile[]=[
 {id:"lp9d949",name:"JW Marriott Hotel Kolkata",city:"Kolkata",country:"IN",address:"4A, J.B.S. Haldane Avenue",image:"https://static.cupid.travel/hotels/519403307.jpg",stars:5,latitude:22.548246,longitude:88.3997},
 {id:"lp1fcac4",name:"Holiday Inn Express Kolkata Airport by IHG",city:"Kolkata",country:"IN",address:"28 Jessore Road, NSCBI Airport, Dum Dum",image:"https://digital.ihg.com/is/image/ihg/holiday-inn-express-kolkata-5837906389-4x3?wid=733",stars:4,latitude:22.64219,longitude:88.432409},
 {id:"lp20ec95",name:"ITC Royal Bengal, a Luxury Collection Hotel, Kolkata",city:"Kolkata",country:"IN",address:"1 JBS Haldane Avenue",image:"https://static.cupid.travel/hotels/463617226.jpg",stars:5,latitude:22.546072,longitude:88.397336},
 {id:"lp993f9",name:"Holiday Inn Kolkata Airport by IHG",city:"Kolkata",country:"IN",address:"Biswa Bangla Sarani, Near City Centre 2",image:"https://static.cupid.travel/hotels/411170657.jpg",stars:5,latitude:22.623187,longitude:88.443379},
];
export function previewHotelSnapshot(scope:{country:string;city:string;page:number},now=Date.now()):{items:HotelProfile[];hasMore:boolean;stale:boolean}|null{
 if(scope.country!=="IN"||scope.city.toLowerCase()!=="kolkata"||scope.page!==1||!Number.isFinite(now)||now<CHECKED_AT||now-CHECKED_AT>=MAX_AGE)return null;
 return {items:records.map(row=>({...row})),hasMore:false,stale:true};
}
