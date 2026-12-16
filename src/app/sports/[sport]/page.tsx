import "server-only";
import {notFound} from "next/navigation";
import {SPORTS,isSport,parseMarketplaceQuery} from "@/lib/sports/core";
import {getHub} from "@/lib/sports/hub";
import {collectionMetadata} from "@/lib/sports/marketplace";
import SportsHub from "@/components/sports/SportsHub";
export const dynamic="force-dynamic";
export const dynamicParams=false;
export function generateStaticParams(){return SPORTS.map(sport=>({sport}));}
type Props={params:Promise<{sport:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params}:Props){const {sport}=await params;if(!isSport(sport))notFound();return collectionMetadata(sport);}
export default async function SportPage({params,searchParams}:Props){
  const {sport}=await params;if(!isSport(sport))notFound();
  const {query,page,invalid}=parseMarketplaceQuery(await searchParams,sport);
  return <SportsHub mode={sport} data={await getHub(query,new Date(),page)} query={query} invalid={invalid}/>;
}
