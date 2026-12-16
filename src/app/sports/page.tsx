import "server-only";
import type {Metadata} from "next";
import {isPublicLaunch,siteUrl} from "@/lib/seo/site";
import {DEFAULT_QUERY,parseQuery} from "@/lib/sports/core";
import {getHub} from "@/lib/sports/hub";
import SportsHub from "@/components/sports/SportsHub";
export const dynamic="force-dynamic";
export const metadata:Metadata={
  title:"Sports Hub — Match insights, tickets & travel | GTH PRO",
  description:"Explore cached cricket, football and tennis match information, reviewed stadium guides and match-day travel.",
  alternates:{canonical:siteUrl("/sports")},
  robots:{index:isPublicLaunch(),follow:isPublicLaunch()},
};
export default async function SportsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const raw=await searchParams,params=new URLSearchParams();
  for(const [key,value] of Object.entries(raw)){
    if(Array.isArray(value))for(const item of value)params.append(key,item);
    else if(typeof value==="string")params.append(key,value);
  }
  const parsed=parseQuery(params),query=parsed??DEFAULT_QUERY;
  return <SportsHub data={await getHub(query)} query={query} invalid={!parsed}/>;
}
