import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("app and website render one shared hotel workspace, directory and discovery",()=>{
 const app=read("src/app/app/hotels/page.tsx"),web=read("src/app/hotels/page.tsx"),workspace=read("src/app/hotels/page.tsx"),placement=read("src/components/hotel/HotelsDiscoveryPlacement.tsx");
 assert.match(app,/<HotelWorkspace\/>/);
 assert.match(web,/export default function HotelsPage\(\)/);
 assert.match(app,/import HotelWorkspace from "\.\.\/\.\.\/hotels\/page"/);
 assert.match(workspace,/<HotelsDiscoveryPlacement currency=/);
 assert.match(placement,/<NearbyHotelDiscovery currency=/);
 assert.match(placement,/pathname==="\/hotels"\|\|pathname==="\/app\/hotels"\|\|pathname==="\/app\/hotels\/directory"/);
 assert.doesNotMatch(app,/fetch\(|createClient|navigator\.geolocation|API_KEY/);
 assert.match(app,/force-static/);
 assert.match(read("src/components/hotel/NearbyHotelDiscovery.tsx"),/fetch\("\/api\/hotels\/discovery"/);
 assert.match(read("src/app/api/hotels/discovery/route.ts"),/private, no-store/);
});
test("selected destinations and restored bookings never start unrelated automatic area previews",()=>{
 const workspace=read("src/app/hotels/page.tsx");
 assert.match(workspace,/!initialName&&!params.has\("placeId"\)&&!params.has\("hotelId"\)&&<HotelsDiscoveryPlacement/);
 assert.match(workspace,/showOffers=\{!initialCity\} showNearby=\{!initialCity\}/);
 assert.match(workspace,/const params = useHotelSearchParams\(\);/);
 assert.match(read("src/components/hotel/useHotelSearchParams.ts"),/useSearchParams\(\)/);
 assert.match(workspace,/setRequestedCountry\(initialCountry\)/);
});
