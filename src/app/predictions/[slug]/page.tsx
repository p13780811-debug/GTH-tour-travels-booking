import "server-only";
import {cache} from "react";
import {notFound,redirect} from "next/navigation";
import {validPredictionSlug} from "@/lib/sports/core";
import {getMatchDetail} from "@/lib/sports/hub";
import {matchMetadata} from "@/lib/sports/marketplace";
import {PredictionDetail} from "@/components/sports/SportsHub";
export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};
const resolve=cache(async(slug:string)=>{
  if(!validPredictionSlug(slug))notFound();
  const detail=await getMatchDetail(slug);
  if(!detail)notFound();
  return detail;
});
export async function generateMetadata({params}:Props){const {slug}=await params;return matchMetadata((await resolve(slug)).match);}
export default async function MatchPage({params}:Props){
  const {slug}=await params,detail=await resolve(slug);
  if(detail.match.predictionSlug!==slug)redirect("/predictions/"+detail.match.predictionSlug);
  return <PredictionDetail {...detail}/>;
}
