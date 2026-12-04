import DiscoveryStartingPoints from "@/components/travel/DiscoveryStartingPoints";
import TravelSectionNav from "@/components/travel/TravelSectionNav";
export default function Loading(){
  return <>
    <TravelSectionNav/>
    <DiscoveryStartingPoints kind="destinations"/>
    <div aria-busy="true" aria-label="Loading the remaining discovery results"/>
  </>;
}
