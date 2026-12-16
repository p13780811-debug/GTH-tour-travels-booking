import type {HotelProfile} from "./nuitee-free-hotels";
/** Dated supplier metadata returned by the connected Nuitee data/hotels
 * Kolkata query on 2026-11-30. No room prices, availability or inferred IDs.
 * Temporary cache-only preview bridge; not a replacement for worldwide feeds.
 * Expires after seven days. Never extend expiry without an actual refresh. */
const CHECKED_AT=Date.parse("2026-11-30T00:00:00Z");
const MAX_AGE=7*86400000;
/** Existing Secondary DB public supplier records exported on 2026-12-15.
 * Each source timestamp below is the actual DB checked_at, not the export date.
 * Temporary last-known-good cache; no rates or availability and no expiry extension. */
const secondaryRecords:readonly {city:string;country:string;checkedAt:string;items:readonly HotelProfile[]}[]=[
 {
  "city": "Dubai",
  "country": "AE",
  "checkedAt": "2026-12-12T06:37:53.828Z",
  "items": [
   {
    "id": "lp1b30d1",
    "name": "Millennium Atria Business Bay",
    "city": "Dubai",
    "country": "AE",
    "address": "Al Abraj Street, Business Bay",
    "image": "https://static.cupid.travel/hotels/210194244.jpg",
    "stars": 5,
    "latitude": 25.180077,
    "longitude": 55.263983
   },
   {
    "id": "lpcdd85",
    "name": "Rove Dubai Marina",
    "city": "Dubai",
    "country": "AE",
    "address": "Dubai Marina Promenade",
    "image": "https://static.cupid.travel/hotels/507477898.jpg",
    "stars": 3,
    "latitude": 25.069579,
    "longitude": 55.12763
   },
   {
    "id": "lp728d1",
    "name": "Roda Amwaj Suites Jumeirah Beach Residence",
    "city": "Dubai",
    "country": "AE",
    "address": "The Walk, Jumeirah Beach Residence",
    "image": "https://static.cupid.travel/hotels/115410207.jpg",
    "stars": null,
    "latitude": 25.074776,
    "longitude": 55.132042
   },
   {
    "id": "lpaa0d7",
    "name": "The Retreat Palm Dubai MGallery by Sofitel",
    "city": "Dubai",
    "country": "AE",
    "address": "Palm Jumeirah",
    "image": "https://static.cupid.travel/hotels/614516158.jpg",
    "stars": 5,
    "latitude": 25.139982,
    "longitude": 55.142548
   },
   {
    "id": "lp6557454e",
    "name": "Hilton Dubai Palm Jumeirah",
    "city": "Dubai",
    "country": "AE",
    "address": "Palm Jumeirah Trunk Road",
    "image": "https://static.cupid.travel/hotels/474927627.jpg",
    "stars": 5,
    "latitude": 25.10589,
    "longitude": 55.146826
   },
   {
    "id": "lp655714dc",
    "name": "Asma Hotel Al Barsha",
    "city": "Dubai",
    "country": "AE",
    "address": "Al Barsha Rd",
    "image": "https://static.cupid.travel/hotels/333049225.jpg",
    "stars": 4,
    "latitude": 25.111021,
    "longitude": 55.196569
   },
   {
    "id": "lp65577b77",
    "name": "The Dubai EDITION",
    "city": "Dubai",
    "country": "AE",
    "address": "Dubai Fountain Street, Downtown",
    "image": "https://static.cupid.travel/hotels/585022145.jpg",
    "stars": 5,
    "latitude": 25.19211,
    "longitude": 55.28068
   },
   {
    "id": "lp9db42",
    "name": "Rove Bur Dubai - Healthcare City",
    "city": "Dubai",
    "country": "AE",
    "address": "19th Street, Oud Metha, Bur Dubai",
    "image": "https://static.cupid.travel/hotels/506156201.jpg",
    "stars": 3,
    "latitude": 25.233912,
    "longitude": 55.314335
   }
  ]
 },
 {
  "city": "Sydney",
  "country": "AU",
  "checkedAt": "2026-12-12T06:39:15.814Z",
  "items": [
   {
    "id": "lp2abf1",
    "name": "Paradox Sydney",
    "city": "Sydney",
    "country": "AU",
    "address": "27 O'Connell Street",
    "image": "https://static.cupid.travel/hotels/232801974.jpg",
    "stars": 5,
    "latitude": -33.865491,
    "longitude": 151.209162
   },
   {
    "id": "lp24d9f",
    "name": "The Fullerton Hotel Sydney",
    "city": "Sydney",
    "country": "AU",
    "address": "1 Martin Place",
    "image": "https://static.cupid.travel/hotels/225502866.jpg",
    "stars": 5,
    "latitude": -33.867717,
    "longitude": 151.207723
   },
   {
    "id": "lp69698",
    "name": "Rydges Sydney Airport Hotel",
    "city": "Sydney",
    "country": "AU",
    "address": "8 Arrival Court",
    "image": "https://static.cupid.travel/hotels/428947812.jpg",
    "stars": 5,
    "latitude": -33.935759,
    "longitude": 151.165159
   },
   {
    "id": "lpaaad5",
    "name": "Travelodge Hotel Sydney Airport",
    "city": "Sydney",
    "country": "AU",
    "address": "289 King Street",
    "image": "https://static.cupid.travel/hotels/400688195.jpg",
    "stars": 4,
    "latitude": -33.928253,
    "longitude": 151.185944
   },
   {
    "id": "lp1b3d5",
    "name": "Sydney Harbour Marriott Hotel at Circular Quay",
    "city": "Sydney",
    "country": "AU",
    "address": "30 Pitt Street",
    "image": "https://static.cupid.travel/hotels/560284917.jpg",
    "stars": 5,
    "latitude": -33.862523,
    "longitude": 151.209211
   },
   {
    "id": "lp1ab43",
    "name": "Sydney Central Hotel managed by The Ascott Limited",
    "city": "Sydney",
    "country": "AU",
    "address": "169-179 Thomas Street",
    "image": "https://static.cupid.travel/hotels/528146822.jpg",
    "stars": 4,
    "latitude": -33.881946,
    "longitude": 151.202326
   },
   {
    "id": "lp1fd5d",
    "name": "Sheraton Grand Sydney Hyde Park",
    "city": "Sydney",
    "country": "AU",
    "address": "161 Elizabeth Street",
    "image": "https://static.cupid.travel/hotels/596210827.jpg",
    "stars": 5,
    "latitude": -33.871724,
    "longitude": 151.20996
   },
   {
    "id": "lp1e2ad",
    "name": "Sir Stamford Circular Quay",
    "city": "Sydney",
    "country": "AU",
    "address": "93 Macquarie Street",
    "image": "https://static.cupid.travel/hotels/106692898.jpg",
    "stars": 5,
    "latitude": -33.86227,
    "longitude": 151.2129
   }
  ]
 },
 {
  "city": "Paris",
  "country": "FR",
  "checkedAt": "2026-12-12T06:39:35.787Z",
  "items": [
   {
    "id": "lp1beec",
    "name": "Hôtel Des Grands Voyageurs",
    "city": "Paris",
    "country": "FR",
    "address": "92 Rue De Vaugirard",
    "image": "https://static.cupid.travel/hotels/528466229.jpg",
    "stars": 4,
    "latitude": 48.846985,
    "longitude": 2.325941
   },
   {
    "id": "lp19f1f",
    "name": "InterContinental Paris Le Grand by IHG",
    "city": "Paris",
    "country": "FR",
    "address": "2 Rue Scribe",
    "image": "https://static.cupid.travel/hotels/245795558.jpg",
    "stars": 5,
    "latitude": 48.870623,
    "longitude": 2.329881
   },
   {
    "id": "lp44d1f",
    "name": "Victoria Palace Hotel",
    "city": "Paris",
    "country": "FR",
    "address": "6 Rue Blaise-Desgoffe",
    "image": "https://static.cupid.travel/hotels/296096843.jpg",
    "stars": 4,
    "latitude": 48.845756,
    "longitude": 2.324447
   },
   {
    "id": "lp2b241",
    "name": "Novotel Paris Les Halles",
    "city": "Paris",
    "country": "FR",
    "address": "8 Place Marguerite De Navarre",
    "image": "https://static.cupid.travel/hotels/328444480.jpg",
    "stars": 4,
    "latitude": 48.860714,
    "longitude": 2.346528
   },
   {
    "id": "lp3aee8",
    "name": "Hotel Vacances Bleues Provinces Opera",
    "city": "Paris",
    "country": "FR",
    "address": "36 rue de l'Echiquier",
    "image": "https://static.cupid.travel/hotels/337902350.jpg",
    "stars": 3,
    "latitude": 48.8717,
    "longitude": 2.349541
   },
   {
    "id": "lp1f4ac",
    "name": "Hotel Malte - Astotel",
    "city": "Paris",
    "country": "FR",
    "address": "63 Rue De Richelieu",
    "image": "https://static.cupid.travel/hotels/99214661.jpg",
    "stars": 4,
    "latitude": 48.867164,
    "longitude": 2.337526
   },
   {
    "id": "lp1ea94",
    "name": "B&B HOTEL Paris 17 Batignolles",
    "city": "Paris",
    "country": "FR",
    "address": "4 Boulevard Berthier",
    "image": "https://static.cupid.travel/hotels/532214259.jpg",
    "stars": 3,
    "latitude": 48.894314,
    "longitude": 2.312344
   },
   {
    "id": "lp31b32",
    "name": "Hôtel le Derby Alma by Inwood Hotels",
    "city": "Paris",
    "country": "FR",
    "address": "8 Avenue Rapp",
    "image": "https://static.cupid.travel/hotels/19308825.jpg",
    "stars": 4,
    "latitude": 48.860388,
    "longitude": 2.300745
   }
  ]
 },
 {
  "city": "London",
  "country": "GB",
  "checkedAt": "2026-12-12T06:38:12.175Z",
  "items": [
   {
    "id": "lp19e0b",
    "name": "Royal Lancaster London",
    "city": "London",
    "country": "GB",
    "address": "Lancaster Terrace",
    "image": "https://static.cupid.travel/hotels/130774650.jpg",
    "stars": 5,
    "latitude": 51.512493,
    "longitude": -0.175103
   },
   {
    "id": "lp99719",
    "name": "Montcalm Royal London House, Autograph Collection",
    "city": "London",
    "country": "GB",
    "address": "22-25 Finsbury Square",
    "image": "https://static.cupid.travel/hotels/538013022.jpg",
    "stars": 5,
    "latitude": 51.521574,
    "longitude": -0.085638
   },
   {
    "id": "lp1bee9",
    "name": "Strand Palace",
    "city": "London",
    "country": "GB",
    "address": "372 The Strand",
    "image": "https://static.cupid.travel/hotels/260560238.jpg",
    "stars": 4,
    "latitude": 51.510719,
    "longitude": -0.121075
   },
   {
    "id": "lp31b8d",
    "name": "Hampton By Hilton London City",
    "city": "London",
    "country": "GB",
    "address": "12-20 Osborn Street",
    "image": "https://static.cupid.travel/hotels/488246226.jpg",
    "stars": 4,
    "latitude": 51.516706,
    "longitude": -0.069734
   },
   {
    "id": "lp3f160",
    "name": "Park Plaza County Hall London",
    "city": "London",
    "country": "GB",
    "address": "1 Addington Street",
    "image": "https://static.cupid.travel/hotels/233361425.jpg",
    "stars": 4,
    "latitude": 51.501281,
    "longitude": -0.116187
   },
   {
    "id": "lp1cb71",
    "name": "The Dilly",
    "city": "London",
    "country": "GB",
    "address": "21 Piccadilly",
    "image": "https://static.cupid.travel/hotels/277933717.jpg",
    "stars": 5,
    "latitude": 51.509311,
    "longitude": -0.136169
   },
   {
    "id": "lp1f890",
    "name": "The Clermont London, Victoria",
    "city": "London",
    "country": "GB",
    "address": "101 Buckingham Palace Road",
    "image": "https://static.cupid.travel/hotels/296916393.jpg",
    "stars": 4,
    "latitude": 51.495684,
    "longitude": -0.145354
   },
   {
    "id": "lp33bd4",
    "name": "Riu Plaza London The Westminster",
    "city": "London",
    "country": "GB",
    "address": "30 John Islip Street",
    "image": "https://static.cupid.travel/hotels/605913128.jpg",
    "stars": 4,
    "latitude": 51.493251,
    "longitude": -0.127137
   }
  ]
 },
 {
  "city": "Hong Kong",
  "country": "HK",
  "checkedAt": "2026-12-12T06:38:58.115Z",
  "items": [
   {
    "id": "lp5adf2",
    "name": "Hotel ICON",
    "city": "Hong Kong",
    "country": "HK",
    "address": "17 Science Museum Rd",
    "image": "https://static.cupid.travel/hotels/61661447.jpg",
    "stars": 5,
    "latitude": 22.300808,
    "longitude": 114.179556
   },
   {
    "id": "lp2482b",
    "name": "The Langham Hong Kong",
    "city": "Hong Kong",
    "country": "HK",
    "address": "8 Peking Road",
    "image": "https://static.cupid.travel/hotels/256988374.jpg",
    "stars": 5,
    "latitude": 22.296422,
    "longitude": 114.169895
   },
   {
    "id": "lp35e93",
    "name": "Cordis, Hong Kong - Langham Hospitality Group",
    "city": "Hong Kong",
    "country": "HK",
    "address": "555 Shanghai Street",
    "image": "https://static.cupid.travel/hotels/53052962.jpg",
    "stars": 5,
    "latitude": 22.317741,
    "longitude": 114.168149
   },
   {
    "id": "lp4bfa4",
    "name": "Harbour Grand Hong Kong",
    "city": "Hong Kong",
    "country": "HK",
    "address": "23, Oil Street, North Point",
    "image": "https://static.cupid.travel/hotels/19241307.jpg",
    "stars": 5,
    "latitude": 22.289111,
    "longitude": 114.191777
   },
   {
    "id": "lp51435",
    "name": "The Royal Garden Tsim Sha Tsui",
    "city": "Hong Kong",
    "country": "HK",
    "address": "69 Mody Road Tsimshatsui East",
    "image": "https://static.cupid.travel/hotels/53605948.jpg",
    "stars": 5,
    "latitude": 22.298522,
    "longitude": 114.177534
   },
   {
    "id": "lp1d5e1",
    "name": "Grand Hyatt Hong Kong",
    "city": "Hong Kong",
    "country": "HK",
    "address": "1 Harbour Road",
    "image": "https://static.cupid.travel/hotels/528734721.jpg",
    "stars": 5,
    "latitude": 22.281219,
    "longitude": 114.1721
   },
   {
    "id": "lp213cd",
    "name": "Royal Plaza Hotel",
    "city": "Hong Kong",
    "country": "HK",
    "address": "193 Prince Edward Road West",
    "image": "https://static.cupid.travel/hotels/13402005.jpg",
    "stars": 5,
    "latitude": 22.324587,
    "longitude": 114.173473
   },
   {
    "id": "lp19b80",
    "name": "Kowloon Shangri-La, Hong Kong",
    "city": "Hong Kong",
    "country": "HK",
    "address": "64 Mody Road",
    "image": "https://static.cupid.travel/hotels/295683727.jpg",
    "stars": 5,
    "latitude": 22.297098,
    "longitude": 114.176745
   }
  ]
 },
 {
  "city": "Delhi",
  "country": "IN",
  "checkedAt": "2026-12-12T06:37:34.067Z",
  "items": [
   {
    "id": "lp65772dc5",
    "name": "Hotel O Empire State",
    "city": "Delhi",
    "country": "IN",
    "address": "12/14/18, Barahi Road, Opposite Metro Pillar No. 850, near Landmark City Centre Mall (Burger Singh,Barista) Bahadurgarh, Delhi",
    "image": "https://static.cupid.travel/hotels/546314685.jpg",
    "stars": 3,
    "latitude": 28.69231,
    "longitude": 76.92939
   },
   {
    "id": "lp657804ec",
    "name": "HOTEL O RAJ STAY",
    "city": "Delhi",
    "country": "IN",
    "address": "Dera Mandi Road Near Radha Swami Satsang Byaas",
    "image": "https://static.cupid.travel/hotels/585708049.jpg",
    "stars": 2,
    "latitude": 28.4417,
    "longitude": 77.17802
   },
   {
    "id": "lp65763bfe",
    "name": "Live as NOD2558",
    "city": "Delhi",
    "country": "IN",
    "address": "Building no 1, Furniture market, Dallupura Road Building no 1, Furniture market, Dallupura Road Building no 1, Furniture market, Dallupura Road Vasundhara",
    "image": "https://static.cupid.travel/hotels/617081959.jpg",
    "stars": 4,
    "latitude": 28.60777,
    "longitude": 77.32076
   },
   {
    "id": "lp65703068",
    "name": "Hotel Z H",
    "city": "Delhi",
    "country": "IN",
    "address": "28 D Block Lane",
    "image": "https://static.cupid.travel/hotels/553876971.jpg",
    "stars": null,
    "latitude": 28.50078,
    "longitude": 77.28375
   },
   {
    "id": "lp65711acc",
    "name": "Hotel A-10 International",
    "city": "Delhi",
    "country": "IN",
    "address": "3244, Gali School Wali Behind Paharganj",
    "image": "https://static.cupid.travel/hotels/ex_496333a2_z.jpg",
    "stars": null,
    "latitude": 28.644134,
    "longitude": 77.214333
   },
   {
    "id": "lp65735b62",
    "name": "Hotel O Moon Light Inn",
    "city": "Delhi",
    "country": "IN",
    "address": "House no.1 near bani camp  Baprola jai vihar najafgarh Nangloi main road, Delhi",
    "image": "https://static.cupid.travel/hotels/606351699.jpg",
    "stars": 3,
    "latitude": 28.63549,
    "longitude": 77.00468
   },
   {
    "id": "lp6573cba0",
    "name": "Hotel Royal Plaza A Family Hotel By Tej Plaza Near IGI Airport",
    "city": "Delhi",
    "country": "IN",
    "address": "Najafgarh Road",
    "image": "https://static.cupid.travel/hotels/618002239.jpg",
    "stars": 4,
    "latitude": 28.5569,
    "longitude": 77.1003
   },
   {
    "id": "lp6574ddfb",
    "name": "Hotel O Happy Stay",
    "city": "Delhi",
    "country": "IN",
    "address": "KH.NO.25/20/2 Rajeev colony narelaRajeev colony, Delhi",
    "image": "https://static.cupid.travel/hotels/620733574.jpg",
    "stars": 3,
    "latitude": 28.860819,
    "longitude": 77.09486
   }
  ]
 },
 {
  "city": "Goa",
  "country": "IN",
  "checkedAt": "2026-12-12T06:37:16.597Z",
  "items": [
   {
    "id": "lp33cba",
    "name": "ITC Grand Goa, a Luxury Collection Resort & Spa, Goa",
    "city": "Goa",
    "country": "IN",
    "address": "Arrossim Beach",
    "image": "https://static.cupid.travel/hotels/493106995.jpg",
    "stars": 5,
    "latitude": 15.329414,
    "longitude": 73.899156
   },
   {
    "id": "lp85b47",
    "name": "Kesarval The Fern Goa, Verna, Series by Marriott",
    "city": "Goa",
    "country": "IN",
    "address": "Verna Plateau",
    "image": "https://static.cupid.travel/hotels/187216313.jpg",
    "stars": 4,
    "latitude": 15.381273,
    "longitude": 73.926536
   },
   {
    "id": "lp656ee431",
    "name": "Alaya Stays 1 BHK with Balcony & Pool - Veera Marina",
    "city": "Goa",
    "country": "IN",
    "address": "Solace, Candolim, Goa 403515",
    "image": "https://static.cupid.travel/hotels/600989321.jpg",
    "stars": 4,
    "latitude": 15.520296,
    "longitude": 73.773251
   },
   {
    "id": "lp657c9251",
    "name": "Georgies wooden homes stay",
    "city": "Goa",
    "country": "IN",
    "address": "House no 2/174/B,near sia signature hotel,Naika Vaddo,Calangute,Goa. 403516 House no 2/174/B",
    "image": "https://static.cupid.travel/hotels/608574685.jpg",
    "stars": 3,
    "latitude": 15.542777,
    "longitude": 73.763178
   },
   {
    "id": "lp656ee42e",
    "name": "Alaya Stays 2 BHK with Balcony & Lift - Veera Marina",
    "city": "Goa",
    "country": "IN",
    "address": "Solace, Candolim, Goa 403515",
    "image": "https://static.cupid.travel/hotels/600990703.jpg",
    "stars": 4,
    "latitude": 15.520287,
    "longitude": 73.773275
   },
   {
    "id": "lp6570be96",
    "name": "La Sea Vue Goa",
    "city": "Goa",
    "country": "IN",
    "address": "House No 415/b Vadddy Candolim Beach",
    "image": "https://static.cupid.travel/hotels/605380964.jpg",
    "stars": null,
    "latitude": 15.510238,
    "longitude": 73.766714
   },
   {
    "id": "lp6575ce64",
    "name": "Daksh Elite Candolim, Goa",
    "city": "Goa",
    "country": "IN",
    "address": "1205, B-4, Anna Vaddo Road , Candolim , Goa 403515",
    "image": "https://static.cupid.travel/hotels/573146631.jpg",
    "stars": 3,
    "latitude": 15.52707,
    "longitude": 73.76653
   },
   {
    "id": "lp65769a54",
    "name": "Cim and Sands",
    "city": "Goa",
    "country": "IN",
    "address": "House No 721, Riviera Palms 2, Mapusa, Arpora, Goa (North). PIN- 403516",
    "image": "https://static.cupid.travel/hotels/581674291.jpg",
    "stars": 4,
    "latitude": 15.56059,
    "longitude": 73.766024
   }
  ]
 },
 {
  "city": "Kolkata",
  "country": "IN",
  "checkedAt": "2026-12-12T06:37:25.327Z",
  "items": [
   {
    "id": "lp9d949",
    "name": "JW Marriott Hotel Kolkata",
    "city": "Kolkata",
    "country": "IN",
    "address": "4A, J.B.S. Haldane Avenue",
    "image": "https://static.cupid.travel/hotels/519403307.jpg",
    "stars": 5,
    "latitude": 22.548246,
    "longitude": 88.3997
   },
   {
    "id": "lp1fcac4",
    "name": "Holiday Inn Express Kolkata Airport by IHG",
    "city": "Kolkata",
    "country": "IN",
    "address": "28 Jessore Road, NSCBI Airport, Dum Dum",
    "image": "https://digital.ihg.com/is/image/ihg/holiday-inn-express-kolkata-5837906389-4x3?wid=733",
    "stars": 4,
    "latitude": 22.64219,
    "longitude": 88.432409
   },
   {
    "id": "lp20ec95",
    "name": "ITC Royal Bengal, a Luxury Collection Hotel, Kolkata",
    "city": "Kolkata",
    "country": "IN",
    "address": "1 JBS Haldane Avenue",
    "image": "https://static.cupid.travel/hotels/463617226.jpg",
    "stars": 5,
    "latitude": 22.546072,
    "longitude": 88.397336
   },
   {
    "id": "lp993f9",
    "name": "Holiday Inn Kolkata Airport by IHG",
    "city": "Kolkata",
    "country": "IN",
    "address": "Biswa Bangla Sarani, Near City Centre 2",
    "image": "https://static.cupid.travel/hotels/411170657.jpg",
    "stars": 5,
    "latitude": 22.623187,
    "longitude": 88.443379
   },
   {
    "id": "lp6dcdd",
    "name": "The Lalit Great Eastern Kolkata",
    "city": "Kolkata",
    "country": "IN",
    "address": "1,2, 3, Old Court House Street",
    "image": "https://static.cupid.travel/hotels/43008657.jpg",
    "stars": 5,
    "latitude": 22.56823,
    "longitude": 88.34935
   },
   {
    "id": "lp6556663d",
    "name": "Fairfield by Marriott Kolkata",
    "city": "Kolkata",
    "country": "IN",
    "address": "CB 218 Action Area 1C New Town",
    "image": "https://static.cupid.travel/hotels/459766077.jpg",
    "stars": 4,
    "latitude": 22.57915,
    "longitude": 88.467919
   },
   {
    "id": "lpb89a7",
    "name": "The Westin Kolkata Rajarhat",
    "city": "Kolkata",
    "country": "IN",
    "address": "Plot No CBD 2 Action Area II New Town",
    "image": "https://static.cupid.travel/hotels/560379084.jpg",
    "stars": 5,
    "latitude": 22.591999,
    "longitude": 88.474385
   },
   {
    "id": "lp66e07",
    "name": "Vivanta Kolkata EM Bypass",
    "city": "Kolkata",
    "country": "IN",
    "address": "1930 Rajdanga Main Road",
    "image": "https://static.cupid.travel/hotels/215052340.jpg",
    "stars": 5,
    "latitude": 22.513999,
    "longitude": 88.398165
   }
  ]
 },
 {
  "city": "Mumbai",
  "country": "IN",
  "checkedAt": "2026-12-12T06:37:07.417Z",
  "items": [
   {
    "id": "lp33e2a",
    "name": "Taj Mahal Tower, Mumbai",
    "city": "Mumbai",
    "country": "IN",
    "address": "Apollo Bunder",
    "image": "https://static.cupid.travel/hotels/31204963.jpg",
    "stars": 5,
    "latitude": 18.921501,
    "longitude": 72.83329
   },
   {
    "id": "lp655c3",
    "name": "The St. Regis Mumbai",
    "city": "Mumbai",
    "country": "IN",
    "address": "462 Senapati Bapat Marg",
    "image": "https://static.cupid.travel/hotels/538777323.jpg",
    "stars": 5,
    "latitude": 18.993899,
    "longitude": 72.82463
   },
   {
    "id": "lp6554d34b",
    "name": "Radisson Blu Mumbai International Airport",
    "city": "Mumbai",
    "country": "IN",
    "address": "Marol Maroshi Road, Near Marol Metro",
    "image": "https://static.cupid.travel/hotels/331987493.jpg",
    "stars": 5,
    "latitude": 19.108043,
    "longitude": 72.879429
   },
   {
    "id": "lp38fc6",
    "name": "JW Marriott Mumbai Juhu",
    "city": "Mumbai",
    "country": "IN",
    "address": "Juhu Tara Road",
    "image": "https://static.cupid.travel/hotels/464597075.jpg",
    "stars": 5,
    "latitude": 19.101958,
    "longitude": 72.826561
   },
   {
    "id": "lp5b6be",
    "name": "Sofitel Mumbai BKC",
    "city": "Mumbai",
    "country": "IN",
    "address": "C-57, Bandra Kurla Complex",
    "image": "https://static.cupid.travel/hotels/555554492.jpg",
    "stars": 5,
    "latitude": 19.067502,
    "longitude": 72.869257
   },
   {
    "id": "lp53882",
    "name": "Courtyard by Marriott Mumbai International Airport",
    "city": "Mumbai",
    "country": "IN",
    "address": "CTS 215, Andheri Kurla Road",
    "image": "https://static.cupid.travel/hotels/622053015.jpg",
    "stars": 5,
    "latitude": 19.113768,
    "longitude": 72.864332
   },
   {
    "id": "lp29660",
    "name": "Hilton Mumbai International Airport Hotel",
    "city": "Mumbai",
    "country": "IN",
    "address": "Sahar Airport Road, Andheri East",
    "image": "https://static.cupid.travel/hotels/490796111.jpg",
    "stars": 5,
    "latitude": 19.104191,
    "longitude": 72.870912
   },
   {
    "id": "lp3ffe7",
    "name": "Trident Bandra Kurla",
    "city": "Mumbai",
    "country": "IN",
    "address": "C-56, G Block, Bandra Kurla Complex",
    "image": "https://static.cupid.travel/hotels/33034375.jpg",
    "stars": 5,
    "latitude": 19.06664,
    "longitude": 72.867529
   }
  ]
 },
 {
  "city": "Tokyo",
  "country": "JP",
  "checkedAt": "2026-12-12T06:36:58.759Z",
  "items": [
   {
    "id": "lp65560928",
    "name": "Tokyo Bay Shiomi Prince Hotel",
    "city": "Tokyo",
    "country": "JP",
    "address": "2-8-16 Shiomi",
    "image": "https://static.cupid.travel/hotels/300681318.jpg",
    "stars": 4,
    "latitude": 35.660204,
    "longitude": 139.817142
   },
   {
    "id": "lp1db0a1",
    "name": "THE BLOSSOM HIBIYA",
    "city": "Tokyo",
    "country": "JP",
    "address": "1-1-13 Shinbashi",
    "image": "https://static.cupid.travel/hotels/216140703.jpg",
    "stars": 4,
    "latitude": 35.668786,
    "longitude": 139.756721
   },
   {
    "id": "lp3ebc9",
    "name": "Hotel Sunroute Plaza Shinjuku",
    "city": "Tokyo",
    "country": "JP",
    "address": "2-3-1 Yoyogi",
    "image": "https://static.cupid.travel/hotels/116770200.jpg",
    "stars": 4,
    "latitude": 35.687119,
    "longitude": 139.699101
   },
   {
    "id": "lp32483",
    "name": "The Royal Park Hotel Iconic Tokyo Shiodome",
    "city": "Tokyo",
    "country": "JP",
    "address": "1-6-3 Higashi-Shimbashi, Minato-ku",
    "image": "https://static.cupid.travel/hotels/30886591.jpg",
    "stars": 4,
    "latitude": 35.663875,
    "longitude": 139.760417
   },
   {
    "id": "lp6f6b8",
    "name": "The Royal Park Hotel Tokyo Haneda Airport Terminal 3",
    "city": "Tokyo",
    "country": "JP",
    "address": "2-6-5 Haneda International Airport",
    "image": "https://static.cupid.travel/hotels/37243411.jpg",
    "stars": 4,
    "latitude": 35.546552,
    "longitude": 139.767928
   },
   {
    "id": "lp74689",
    "name": "Tobu Hotel Levant Tokyo",
    "city": "Tokyo",
    "country": "JP",
    "address": "1-2-2 Kinshi, Sumida-ku",
    "image": "https://static.cupid.travel/hotels/249445191.jpg",
    "stars": 4,
    "latitude": 35.69679,
    "longitude": 139.810866
   },
   {
    "id": "lp21e1d",
    "name": "Grand Nikko Tokyo Daiba",
    "city": "Tokyo",
    "country": "JP",
    "address": "2-6-1 Daiba",
    "image": "https://static.cupid.travel/hotels/117744158.jpg",
    "stars": 5,
    "latitude": 35.625222,
    "longitude": 139.771525
   },
   {
    "id": "lp21b30d",
    "name": "APA Hotel & Resort Ryogoku Ekimae Tower",
    "city": "Tokyo",
    "country": "JP",
    "address": "1-11-10 Yokoami",
    "image": "https://static.cupid.travel/hotels/294505779.jpg",
    "stars": 3,
    "latitude": 35.697427,
    "longitude": 139.794395
   }
  ]
 },
 {
  "city": "Kuala Lumpur",
  "country": "MY",
  "checkedAt": "2026-12-12T06:39:26.173Z",
  "items": [
   {
    "id": "lp3babb",
    "name": "Traders Hotel, Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "Kuala Lumpur City Centre",
    "image": "https://static.cupid.travel/hotels/602814529.jpg",
    "stars": 5,
    "latitude": 3.153794,
    "longitude": 101.715009
   },
   {
    "id": "lp6556a9f4",
    "name": "EQ Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "Equatorial Plaza, Jalan Sultan Ismail",
    "image": "https://static.cupid.travel/hotels/571007487.jpg",
    "stars": 5,
    "latitude": 3.153055,
    "longitude": 101.709761
   },
   {
    "id": "lp1f707",
    "name": "Mandarin Oriental, Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "Kuala Lumpur City Centre",
    "image": "https://static.cupid.travel/hotels/598529607.jpg",
    "stars": 5,
    "latitude": 3.155926,
    "longitude": 101.711458
   },
   {
    "id": "lp23838",
    "name": "Sunway Resort Hotel",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "Persiaran Lagoon, Bandar Sunway",
    "image": "https://static.cupid.travel/hotels/591410121.jpg",
    "stars": 5,
    "latitude": 3.071241,
    "longitude": 101.608979
   },
   {
    "id": "lp18e557",
    "name": "Pavilion Hotel Kuala Lumpur Managed by Banyan Tree",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "170 Jalan Bukit Bintang",
    "image": "https://static.cupid.travel/hotels/179258006.jpg",
    "stars": 5,
    "latitude": 3.148376,
    "longitude": 101.715244
   },
   {
    "id": "lp6558980f",
    "name": "Pan Pacific Serviced Suites Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "Jalan Sultan Ismail",
    "image": "https://static.cupid.travel/hotels/412142197.jpg",
    "stars": 5,
    "latitude": 3.144643,
    "longitude": 101.712198
   },
   {
    "id": "lp1abe0",
    "name": "JW Marriott Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "183 Jalan Bukit Bintang",
    "image": "https://static.cupid.travel/hotels/491529922.jpg",
    "stars": 5,
    "latitude": 3.147645,
    "longitude": 101.713099
   },
   {
    "id": "lp64e44",
    "name": "Grand Hyatt Kuala Lumpur",
    "city": "Kuala Lumpur",
    "country": "MY",
    "address": "12 Jalan Pinang",
    "image": "https://static.cupid.travel/hotels/243788400.jpg",
    "stars": 5,
    "latitude": 3.153409,
    "longitude": 101.712249
   }
  ]
 },
 {
  "city": "Amsterdam",
  "country": "NL",
  "checkedAt": "2026-12-12T06:38:30.375Z",
  "items": [
   {
    "id": "lp225fcf",
    "name": "nhow Amsterdam Rai",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Europaboulevard 2b",
    "image": "https://static.cupid.travel/hotels/613541461.jpg",
    "stars": 4,
    "latitude": 52.338489,
    "longitude": 4.891107
   },
   {
    "id": "lp2fd20",
    "name": "Anantara Grand Hotel Krasnapolsky Amsterdam",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Dam 9",
    "image": "https://static.cupid.travel/hotels/470251896.jpg",
    "stars": 5,
    "latitude": 52.372696,
    "longitude": 4.894262
   },
   {
    "id": "lpd55fc",
    "name": "Hotel Jakarta Amsterdam",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Javakade 766",
    "image": "https://static.cupid.travel/hotels/362132237.jpg",
    "stars": 4,
    "latitude": 52.379111,
    "longitude": 4.922304
   },
   {
    "id": "lp450d2",
    "name": "Hotel Estheréa",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Singel 303-309",
    "image": "https://static.cupid.travel/hotels/605628245.jpg",
    "stars": 4,
    "latitude": 52.370473,
    "longitude": 4.888491
   },
   {
    "id": "lp1e279",
    "name": "Park Plaza Victoria Amsterdam",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Damrak 1-5",
    "image": "https://static.cupid.travel/hotels/476255532.jpg",
    "stars": 4,
    "latitude": 52.377348,
    "longitude": 4.897775
   },
   {
    "id": "lpa9138",
    "name": "Park Inn by Radisson Amsterdam City West",
    "city": "Amsterdam",
    "country": "NL",
    "address": "La Guardiaweg 59",
    "image": "https://static.cupid.travel/hotels/499912723.jpg",
    "stars": 4,
    "latitude": 52.390137,
    "longitude": 4.842565
   },
   {
    "id": "lpb6ea1",
    "name": "Monet Garden Hotel Amsterdam",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Valkenburgerstraat 76",
    "image": "https://static.cupid.travel/hotels/172616471.jpg",
    "stars": 4,
    "latitude": 52.369788,
    "longitude": 4.907262
   },
   {
    "id": "lp1f92e",
    "name": "NYX Hotel Amsterdam Rembrandt Square",
    "city": "Amsterdam",
    "country": "NL",
    "address": "Amstel 144",
    "image": "https://static.cupid.travel/hotels/521273835.jpg",
    "stars": 4,
    "latitude": 52.367005,
    "longitude": 4.898765
   }
  ]
 },
 {
  "city": "Rotterdam",
  "country": "NL",
  "checkedAt": "2026-12-12T06:38:21.263Z",
  "items": [
   {
    "id": "lp694e5",
    "name": "Holiday Inn Express Rotterdam - Central Station by IHG",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Weena 121",
    "image": "https://static.cupid.travel/hotels/256225219.jpg",
    "stars": 3,
    "latitude": 51.924353,
    "longitude": 4.47608
   },
   {
    "id": "lp684f7",
    "name": "Haven Hotel Rotterdam, Curio Collection by Hilton",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Leuvehaven 77",
    "image": "https://static.cupid.travel/hotels/503574383.jpg",
    "stars": 5,
    "latitude": 51.912981,
    "longitude": 4.4824
   },
   {
    "id": "lp1ba04",
    "name": "Hilton Rotterdam",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Weena 10",
    "image": "https://static.cupid.travel/hotels/484071438.jpg",
    "stars": 5,
    "latitude": 51.923436,
    "longitude": 4.477315
   },
   {
    "id": "lp6d6ef",
    "name": "ibis Rotterdam City Centre",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Wijnhaven 12",
    "image": "https://static.cupid.travel/hotels/584632653.jpg",
    "stars": 3,
    "latitude": 51.917636,
    "longitude": 4.489266
   },
   {
    "id": "lp6b4ee",
    "name": "nhow Rotterdam",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Wilhelminakade 137",
    "image": "https://static.cupid.travel/hotels/412332911.jpg",
    "stars": 4,
    "latitude": 51.906641,
    "longitude": 4.488494
   },
   {
    "id": "lp6556fd0d",
    "name": "Postillion Hotel Rotterdam City Centre",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Meent 110",
    "image": "https://static.cupid.travel/hotels/286267274.jpg",
    "stars": 4,
    "latitude": 51.921486,
    "longitude": 4.481023
   },
   {
    "id": "lp6cd3a",
    "name": "citizenM Rotterdam",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Gelderse plein 50",
    "image": "https://static.cupid.travel/hotels/269932674.jpg",
    "stars": 4,
    "latitude": 51.919646,
    "longitude": 4.4905
   },
   {
    "id": "lpc5cc5",
    "name": "Room Mate Bruno, Rotterdam",
    "city": "Rotterdam",
    "country": "NL",
    "address": "Wilhelminakade 52-58",
    "image": "https://static.cupid.travel/hotels/159072045.jpg",
    "stars": 4,
    "latitude": 51.906343,
    "longitude": 4.488507
   }
  ]
 },
 {
  "city": "Doha",
  "country": "QA",
  "checkedAt": "2026-12-12T06:39:07.051Z",
  "items": [
   {
    "id": "lp65584a3a",
    "name": "Wyndham Grand Doha West Bay Beach",
    "city": "Doha",
    "country": "QA",
    "address": "Diplomatic Street West Bay",
    "image": "https://static.cupid.travel/hotels/609167328.jpg",
    "stars": 5,
    "latitude": 25.329893,
    "longitude": 51.529083
   },
   {
    "id": "lp3f530",
    "name": "Rixos Gulf Hotel Doha",
    "city": "Doha",
    "country": "QA",
    "address": "Ras Abu Aboud Street",
    "image": "https://static.cupid.travel/hotels/526963204.jpg",
    "stars": 5,
    "latitude": 25.286506,
    "longitude": 51.562158
   },
   {
    "id": "lp18dad4",
    "name": "Mandarin Oriental, Doha",
    "city": "Doha",
    "country": "QA",
    "address": "Barahat Msheireb Street",
    "image": "https://static.cupid.travel/hotels/589089251.jpg",
    "stars": 5,
    "latitude": 25.286257,
    "longitude": 51.525674
   },
   {
    "id": "lp19d4d",
    "name": "Sheraton Grand Doha Resort & Convention Hotel",
    "city": "Doha",
    "country": "QA",
    "address": "Al Corniche Street",
    "image": "https://static.cupid.travel/hotels/426592282.jpg",
    "stars": 5,
    "latitude": 25.318503,
    "longitude": 51.535985
   },
   {
    "id": "lp65547483",
    "name": "Aleph Doha Residences, Curio Collection By Hilton",
    "city": "Doha",
    "country": "QA",
    "address": "Aba Al Hanin Bil Hanin Street",
    "image": "https://static.cupid.travel/hotels/490849977.jpg",
    "stars": 5,
    "latitude": 25.327,
    "longitude": 51.534973
   },
   {
    "id": "lp6558954b",
    "name": "Waldorf Astoria Doha West Bay",
    "city": "Doha",
    "country": "QA",
    "address": "Al Shaghya Street Al Dafna",
    "image": "https://static.cupid.travel/hotels/568782947.jpg",
    "stars": 5,
    "latitude": 25.327229,
    "longitude": 51.533108
   },
   {
    "id": "lp8c428",
    "name": "Souq Waqif Boutique Hotels - Tivoli",
    "city": "Doha",
    "country": "QA",
    "address": "Souq Waqif",
    "image": "https://static.cupid.travel/hotels/186869837.jpg",
    "stars": 5,
    "latitude": 25.287818,
    "longitude": 51.532394
   },
   {
    "id": "lp40c96",
    "name": "W Doha",
    "city": "Doha",
    "country": "QA",
    "address": "West Bay",
    "image": "https://static.cupid.travel/hotels/592822439.jpg",
    "stars": 5,
    "latitude": 25.32886,
    "longitude": 51.529897
   }
  ]
 },
 {
  "city": "Singapore",
  "country": "SG",
  "checkedAt": "2026-12-12T06:38:02.815Z",
  "items": [
   {
    "id": "lp65547954",
    "name": "The Clan Hotel Singapore by Far East Hospitality",
    "city": "Singapore",
    "country": "SG",
    "address": "10 Cross Street",
    "image": "https://static.cupid.travel/hotels/280300078.jpg",
    "stars": 5,
    "latitude": 1.282487,
    "longitude": 103.849051
   },
   {
    "id": "lp66dcf",
    "name": "PARKROYAL COLLECTION Pickering, Singapore",
    "city": "Singapore",
    "country": "SG",
    "address": "3 Upper Pickering Street",
    "image": "https://static.cupid.travel/hotels/613761238.jpg",
    "stars": 5,
    "latitude": 1.285802,
    "longitude": 103.846365
   },
   {
    "id": "lp2f0a1",
    "name": "The Fullerton Hotel Singapore",
    "city": "Singapore",
    "country": "SG",
    "address": "1 Fullerton Square",
    "image": "https://static.cupid.travel/hotels/237415834.jpg",
    "stars": 5,
    "latitude": 1.28559,
    "longitude": 103.853057
   },
   {
    "id": "lp235eb",
    "name": "PARKROYAL COLLECTION Marina Bay, Singapore",
    "city": "Singapore",
    "country": "SG",
    "address": "6 Raffles Boulevard Marina Square",
    "image": "https://static.cupid.travel/hotels/252066931.jpg",
    "stars": 5,
    "latitude": 1.291465,
    "longitude": 103.857389
   },
   {
    "id": "lp18d518",
    "name": "Village Hotel Sentosa by Far East Hospitality",
    "city": "Singapore",
    "country": "SG",
    "address": "10 Artillery Avenue, #02-01",
    "image": "https://static.cupid.travel/hotels/165003870.jpg",
    "stars": 4,
    "latitude": 1.252535,
    "longitude": 103.820064
   },
   {
    "id": "lpadac1",
    "name": "YOTEL Singapore Orchard Road",
    "city": "Singapore",
    "country": "SG",
    "address": "366 Orchard Road",
    "image": "https://static.cupid.travel/hotels/308960705.jpg",
    "stars": 4,
    "latitude": 1.306061,
    "longitude": 103.830281
   },
   {
    "id": "lp6b48e",
    "name": "Holiday Inn Express Singapore Clarke Quay by IHG",
    "city": "Singapore",
    "country": "SG",
    "address": "2 Magazine Road",
    "image": "https://static.cupid.travel/hotels/250456638.jpg",
    "stars": 4,
    "latitude": 1.288906,
    "longitude": 103.842114
   },
   {
    "id": "lp1cf25",
    "name": "Carlton Hotel Singapore",
    "city": "Singapore",
    "country": "SG",
    "address": "76 Bras Basah Road",
    "image": "https://static.cupid.travel/hotels/497315109.jpg",
    "stars": 5,
    "latitude": 1.295796,
    "longitude": 103.852277
   }
  ]
 },
 {
  "city": "Bangkok",
  "country": "TH",
  "checkedAt": "2026-12-12T06:37:43.929Z",
  "items": [
   {
    "id": "lp96a62",
    "name": "SKYVIEW Hotel Bangkok - Sukhumvit",
    "city": "Bangkok",
    "country": "TH",
    "address": "12 Sukhumvit 24, Klongton",
    "image": "https://static.cupid.travel/hotels/80440988.jpg",
    "stars": 5,
    "latitude": 13.729208,
    "longitude": 100.56911
   },
   {
    "id": "lp6557cd88",
    "name": "Ascott Thonglor Bangkok",
    "city": "Bangkok",
    "country": "TH",
    "address": "1 SOI SUKHUMVIT 59 BOONCHANA",
    "image": "https://static.cupid.travel/hotels/353173521.jpg",
    "stars": 5,
    "latitude": 13.722673,
    "longitude": 100.580997
   },
   {
    "id": "lp3964e",
    "name": "Millennium Hilton Bangkok",
    "city": "Bangkok",
    "country": "TH",
    "address": "123 Charoennakorn Road",
    "image": "https://static.cupid.travel/hotels/483811801.jpg",
    "stars": 5,
    "latitude": 13.728749,
    "longitude": 100.510775
   },
   {
    "id": "lp35d80",
    "name": "lebua at State Tower",
    "city": "Bangkok",
    "country": "TH",
    "address": "State Tower 1055/111 Silom Road",
    "image": "https://static.cupid.travel/hotels/494994218.jpg",
    "stars": 5,
    "latitude": 13.721837,
    "longitude": 100.516904
   },
   {
    "id": "lp1c0bc",
    "name": "Shangri-La Bangkok",
    "city": "Bangkok",
    "country": "TH",
    "address": "89 Soi Wat Suan Plu, New Road",
    "image": "https://static.cupid.travel/hotels/326418696.jpg",
    "stars": 5,
    "latitude": 13.721266,
    "longitude": 100.514565
   },
   {
    "id": "lp7b7ae",
    "name": "Amara Bangkok Hotel",
    "city": "Bangkok",
    "country": "TH",
    "address": "180/1 Surawong Road, Sipraya",
    "image": "https://static.cupid.travel/hotels/77528467.jpg",
    "stars": 5,
    "latitude": 13.728694,
    "longitude": 100.527114
   },
   {
    "id": "lp1f491",
    "name": "Banyan Tree Bangkok",
    "city": "Bangkok",
    "country": "TH",
    "address": "21/100 South Sathon Road",
    "image": "https://static.cupid.travel/hotels/504142247.jpg",
    "stars": 5,
    "latitude": 13.723637,
    "longitude": 100.539692
   },
   {
    "id": "lp20eb2",
    "name": "Amari Bangkok",
    "city": "Bangkok",
    "country": "TH",
    "address": "847 Petchburi Road",
    "image": "https://static.cupid.travel/hotels/354416692.jpg",
    "stars": 5,
    "latitude": 13.750901,
    "longitude": 100.53974
   }
  ]
 },
 {
  "city": "Istanbul",
  "country": "TR",
  "checkedAt": "2026-12-12T06:38:49.634Z",
  "items": [
   {
    "id": "lp6a87c",
    "name": "Hilton Istanbul Bomonti",
    "city": "Istanbul",
    "country": "TR",
    "address": "Silahsor Cad. No: 42 Bomonti Sisli",
    "image": "https://static.cupid.travel/hotels/483737377.jpg",
    "stars": 5,
    "latitude": 41.059046,
    "longitude": 28.979442
   },
   {
    "id": "lp1f85b",
    "name": "Conrad Istanbul Bosphorus",
    "city": "Istanbul",
    "country": "TR",
    "address": "Cihannuma Mahallesi, Saray Caddesi No:5",
    "image": "https://static.cupid.travel/hotels/483737718.jpg",
    "stars": 5,
    "latitude": 41.047042,
    "longitude": 29.009088
   },
   {
    "id": "lp8a2f3",
    "name": "Radisson Blu Hotel Istanbul Ottomare",
    "city": "Istanbul",
    "country": "TR",
    "address": "Kazlicesme Mah. Abay Cad No: 223",
    "image": "https://static.cupid.travel/hotels/603514877.jpg",
    "stars": null,
    "latitude": 40.982339,
    "longitude": 28.897575
   },
   {
    "id": "lp834af",
    "name": "Crowne Plaza Florya Istanbul by IHG",
    "city": "Istanbul",
    "country": "TR",
    "address": "Yesilkoy Halkali Caddesi No: 95",
    "image": "https://static.cupid.travel/hotels/423676248.jpg",
    "stars": 5,
    "latitude": 40.963884,
    "longitude": 28.8021
   },
   {
    "id": "lp6f3c8",
    "name": "Sura Hagia Sophia Hotel",
    "city": "Istanbul",
    "country": "TR",
    "address": "Divanyolu Cd. Alemdar Mah.",
    "image": "https://static.cupid.travel/hotels/224034800.jpg",
    "stars": 5,
    "latitude": 41.008731,
    "longitude": 28.976364
   },
   {
    "id": "lp65572390",
    "name": "Address Istanbul",
    "city": "Istanbul",
    "country": "TR",
    "address": "Unalan Mah. Libadiye Cad. No:82F, G Blok",
    "image": "https://static.cupid.travel/hotels/360149588.jpg",
    "stars": 5,
    "latitude": 41.003203,
    "longitude": 29.06817
   },
   {
    "id": "lp6a1c2",
    "name": "Radisson Blu Hotel, Istanbul Sisli",
    "city": "Istanbul",
    "country": "TR",
    "address": "19 Mayis Cad. No 2 Sisli",
    "image": "https://static.cupid.travel/hotels/246503103.jpg",
    "stars": 5,
    "latitude": 41.061708,
    "longitude": 28.988779
   }
  ]
 },
 {
  "city": "New York",
  "country": "US",
  "checkedAt": "2026-12-12T06:38:38.857Z",
  "items": [
   {
    "id": "lp6556b4da",
    "name": "Arlo Midtown",
    "city": "New York",
    "country": "US",
    "address": "351 West 38th Street",
    "image": "https://static.cupid.travel/hotels/404668075.jpg",
    "stars": 4,
    "latitude": 40.755763,
    "longitude": -73.993859
   },
   {
    "id": "lp6556d4bf",
    "name": "Riu Plaza Manhattan Times Square",
    "city": "New York",
    "country": "US",
    "address": "145 West 47th Street",
    "image": "https://static.cupid.travel/hotels/340258150.jpg",
    "stars": 4,
    "latitude": 40.758951,
    "longitude": -73.983386
   },
   {
    "id": "lp65570808",
    "name": "Margaritaville Resort Times Square",
    "city": "New York",
    "country": "US",
    "address": "560 7th Ave",
    "image": "https://static.cupid.travel/hotels/312889835.jpg",
    "stars": 4,
    "latitude": 40.755045,
    "longitude": -73.988031
   },
   {
    "id": "lpa80aa",
    "name": "LUMA Hotel - Times Square",
    "city": "New York",
    "country": "US",
    "address": "120 West 41st St",
    "image": "https://static.cupid.travel/hotels/592213664.jpg",
    "stars": 4,
    "latitude": 40.754546,
    "longitude": -73.985705
   },
   {
    "id": "lpa9363",
    "name": "Hilton Garden Inn NYC Financial Center/Manhattan Downtown",
    "city": "New York",
    "country": "US",
    "address": "6 Water St",
    "image": "https://static.cupid.travel/hotels/484656765.jpg",
    "stars": 3,
    "latitude": 40.702828,
    "longitude": -74.012179
   },
   {
    "id": "lpe0493",
    "name": "Moxy NYC Chelsea",
    "city": "New York",
    "country": "US",
    "address": "105 West 28th Street",
    "image": "https://static.cupid.travel/hotels/617911516.jpg",
    "stars": 3,
    "latitude": 40.746336,
    "longitude": -73.991064
   },
   {
    "id": "lp65581c57",
    "name": "Moxy NYC Lower East Side",
    "city": "New York",
    "country": "US",
    "address": "145 BOWERY",
    "image": "https://static.cupid.travel/hotels/448694373.jpg",
    "stars": 3,
    "latitude": 40.71902,
    "longitude": -73.994235
   },
   {
    "id": "lpa5464",
    "name": "Park Terrace Hotel",
    "city": "New York",
    "country": "US",
    "address": "18 West 40th St",
    "image": "https://static.cupid.travel/hotels/163517812.jpg",
    "stars": 4,
    "latitude": 40.752494,
    "longitude": -73.983108
   }
  ]
 }
];
export function reviewedSecondaryHotelSnapshot(scope:{country:string;city:string;page:number},now=Date.now()):{items:HotelProfile[];hasMore:boolean;stale:boolean}|null{
 if(scope.page!==1||!Number.isFinite(now))return null;
 const entry=secondaryRecords.find(row=>row.country===scope.country&&row.city.toLocaleLowerCase("en")===scope.city.toLocaleLowerCase("en"));
 if(!entry)return null;
 const checked=Date.parse(entry.checkedAt);
 if(now<checked||now-checked>=MAX_AGE)return null;
 return {items:entry.items.map(row=>({...row})),hasMore:false,stale:true};
}
const records:readonly HotelProfile[]=[
 {id:"lp9d949",name:"JW Marriott Hotel Kolkata",city:"Kolkata",country:"IN",address:"4A, J.B.S. Haldane Avenue",image:"https://static.cupid.travel/hotels/519403307.jpg",stars:5,latitude:22.548246,longitude:88.3997},
 {id:"lp1fcac4",name:"Holiday Inn Express Kolkata Airport by IHG",city:"Kolkata",country:"IN",address:"28 Jessore Road, NSCBI Airport, Dum Dum",image:"https://digital.ihg.com/is/image/ihg/holiday-inn-express-kolkata-5837906389-4x3?wid=733",stars:4,latitude:22.64219,longitude:88.432409},
 {id:"lp20ec95",name:"ITC Royal Bengal, a Luxury Collection Hotel, Kolkata",city:"Kolkata",country:"IN",address:"1 JBS Haldane Avenue",image:"https://static.cupid.travel/hotels/463617226.jpg",stars:5,latitude:22.546072,longitude:88.397336},
 {id:"lp993f9",name:"Holiday Inn Kolkata Airport by IHG",city:"Kolkata",country:"IN",address:"Biswa Bangla Sarani, Near City Centre 2",image:"https://static.cupid.travel/hotels/411170657.jpg",stars:5,latitude:22.623187,longitude:88.443379},
];
export function previewHotelSnapshot(scope:{country:string;city:string;page:number},now=Date.now()):{items:HotelProfile[];hasMore:boolean;stale:boolean}|null{
 const recent=reviewedSecondaryHotelSnapshot(scope,now);if(recent)return recent;
 if(scope.country!=="IN"||scope.city.toLowerCase()!=="kolkata"||scope.page!==1||!Number.isFinite(now)||now<CHECKED_AT||now-CHECKED_AT>=MAX_AGE)return null;
 return {items:records.map(row=>({...row})),hasMore:false,stale:true};
}
