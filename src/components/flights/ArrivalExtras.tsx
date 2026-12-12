import "server-only";
import {resolveMediaList} from "@/lib/media/mediaFactory";
import MediaCredits from "@/components/media/MediaCredits";
import {getSupplierCatalog} from "@/lib/tours/supplier-catalog";
import ConnectedExperienceProductCard from "@/components/travel/ConnectedExperienceProductCard";

export function arrivalPhotos(code:string){
 return resolveMediaList((["transfers","cars","tour","flights"] as const).map(category=>({
  category,slug:"arrival:"+code+":"+category
 })));
}

export function ArrivalPhoto({photo}:{photo:ReturnType<typeof arrivalPhotos>[number]}){
 if(!photo)return null;
 return <div>
  <img src={photo.url} alt={photo.alt} width={640} height={320} loading="lazy" decoding="async" className="aspect-[2/1] w-full rounded-xl object-cover"/>
  <MediaCredits selections={[photo]}/>
 </div>;
}

export async function ArrivalTours({city,countryCode}:{city:string;countryCode:string}){
 if(!city||! /^[A-Z]{2}$/.test(countryCode))return null;
 const country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(countryCode);
 if(!country)return null;
 // The shared server catalogue validates the city, country, supplier photo and
 // tracked link. Only the destination is sent, never the passenger itinerary.
 const result=await getSupplierCatalog({city,currency:"USD",page:"1"},"arrival",country);
 const images=new Set<string>();
 const items=result.items.slice().sort((a,b)=>Number(b.kind==="audio-tour")-Number(a.kind==="audio-tour")).filter(item=>{
  if(images.has(item.image))return false;
  images.add(item.image);
  return true;
 }).slice(0,3);
 if(!items.length)return null;
 return <section aria-label={"Tours and tickets in "+city} className="space-y-3">
  <h3 className="text-lg font-bold">Explore {city} at your own pace</h3>
  <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
   {items.map(product=><ConnectedExperienceProductCard key={product.id} product={product}/>)}
  </div>
 </section>;
}
