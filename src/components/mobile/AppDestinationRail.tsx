import {appHomePlaces} from "@/lib/mobile/home-audience";
import type {AppArea} from "@/lib/mobile/app-area";
import AppHomeDiscovery from "./AppHomeDiscovery";
/** Optional bounded country inventory never blocks the command hero. */
export default async function AppDestinationRail({area}:{area:AppArea}){
 const places=await appHomePlaces(area);
 return <AppHomeDiscovery places={places}/>;
}
