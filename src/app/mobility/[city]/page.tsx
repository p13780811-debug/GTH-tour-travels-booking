import type {Metadata} from "next";
import {notFound,permanentRedirect} from "next/navigation";
import MobilityView from "@/components/mobility/MobilityView";
import {getMobilityLookup} from "@/lib/mobility/catalog";
import {unstable_noStore as noStore} from "next/cache";
import Link from "next/link";
import {MOBILITY_CITIES,mobilityHref} from "@/lib/mobility/city";
import {isPublicLaunch,safeStructuredData,siteUrl} from "@/lib/seo/site";

export const revalidate=3600;
export function generateStaticParams(){return []; }
type Props={params:Promise<{city:string}>};

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {city,unavailable}=await getMobilityLookup((await params).city).catch(()=>({city:null,unavailable:true}));
  if(!city&&unavailable){noStore();return {title:"Mobility temporarily unavailable | GTH PRO",robots:{index:false,follow:true}};}
  if(!city)return {title:"City not found",robots:{index:false,follow:true}};
  const place=[city.name,city.country].filter(Boolean).join(", ");
  const title=place+" Mobility · Traffic, Transit & Driver Tools";
  const description="Plan travel in "+city.name+" with local transit information, recent community traffic reports and free driver earnings and fuel tools.";
  const path=mobilityHref(city);
  return {title,description,alternates:{canonical:path},robots:{index:isPublicLaunch()&&MOBILITY_CITIES.some(hub=>hub.slug===city.slug),follow:true},
    openGraph:{title,description,url:siteUrl(path),type:"website"}};
}

export default async function CityMobilityPage({params}:Props){
  const {city:slug}=await params;
  const {city,unavailable}=await getMobilityLookup(slug).catch(()=>({city:null,unavailable:true}));
  if(!city&&unavailable){noStore();return <main className="gth-container py-12 text-[var(--text)]"><h1>Mobility temporarily unavailable</h1><p className="mt-3 text-[var(--text-soft)]" role="status">City information could not be refreshed. Browse the available city guides or retry shortly.</p><Link href="/mobility" className="gth-btn-gold mt-5 inline-flex min-h-11 items-center px-4">Explore mobility</Link></main>;}
  if(!city)notFound();
  if(unavailable)noStore();
  if(city.slug!==slug)permanentRedirect(mobilityHref(city));
  const schema={"@context":"https://schema.org","@type":"WebApplication",name:city.name+" Mobility",
    url:siteUrl(mobilityHref(city)),applicationCategory:"TravelApplication",operatingSystem:"Web",offers:{"@type":"Offer",price:0},
    description:"Local transit information, community reporting and driver tools for "+city.name+"."};
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeStructuredData(schema)}}/>
    <MobilityView city={city} cityPage cacheReady={!unavailable}/>
  </>;
}
