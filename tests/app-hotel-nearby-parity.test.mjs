import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("app and website reuse the same supplier discovery without SSR or a separate API",()=>{
 const page=read("src/app/app/hotels/page.tsx"),app=read("src/app/app/hotels/AppNearbyHotels.tsx"),web=read("src/components/hotel/HotelsDiscoveryPlacement.tsx");
 assert.match(page,/<Suspense fallback=\{<p role="status"[^\n]+\n\s*<AppNearbyHotels \/>/);
 assert.match(app,/<NearbyHotelDiscovery currency=/);
 assert.match(web,/<NearbyHotelDiscovery currency=/);
 assert.doesNotMatch(app,/fetch\(|createClient|navigator\.geolocation|API_KEY|initialArea=/);
 assert.doesNotMatch(page,/force-dynamic|MobileAppSection/);
 assert.match(read("src/components/hotel/NearbyHotelDiscovery.tsx"),/fetch\("\/api\/hotels\/discovery"/);
 assert.match(read("src/app/api/hotels/discovery/route.ts"),/private, no-store/);
});

test("the immutable app hotel shell applies URL intent only after matching initial hydration",()=>{
 const app=read("src/app/app/hotels/AppNearbyHotels.tsx");
 assert.match(app,/useSyncExternalStore\(subscribe,clientSnapshot,serverSnapshot\)/);
 assert.match(app,/serverSnapshot=\(\)=>false/);
 assert.match(app,/if\(!mounted\|\|/);
 assert.match(app,/["']city["']/);
});
