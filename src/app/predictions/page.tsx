import "server-only";
import {parseMarketplaceQuery} from "@/lib/sports/core";
import {getHub} from "@/lib/sports/hub";
import {collectionMetadata} from "@/lib/sports/marketplace";
import SportsHub from "@/components/sports/SportsHub";
export const dynamic="force-dynamic";
export function generateMetadata(){return collectionMetadata("predictions");}
export default async function PredictionsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {query,page,invalid}=parseMarketplaceQuery(await searchParams);
  return <SportsHub mode="predictions" data={await getHub(query,new Date(),page)} query={query} invalid={invalid}/>;
}
