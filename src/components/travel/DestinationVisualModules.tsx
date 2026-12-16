import "server-only";
import {inspectImage} from "@/lib/media/image-header";
import {unstable_cache} from "next/cache";
import {cleanLinkCountry,cleanLinkPlace} from "@/lib/router/deepLinkFactory";
import {getSupplierAttractions,getSupplierCatalog,type SupplierAttraction} from "@/lib/tours/supplier-catalog";
import {supplierImage,type SupplierProduct} from "@/lib/tours/supplier-products";
import {destinationSupplierIdentity,matchesDestinationSupplierCity} from "@/lib/tours/destination-supplier-identity";
import {selectSightCards,experienceRegion,type SightCandidate} from "@/lib/travel/destination-visual-policy.mjs";
import {destinationBanners,visualPartnerHref} from "@/lib/travel/partner-banners";
import DestinationSightCarousel from "./DestinationSightCarousel";

// Keep only content digests in the cache. Never trust a success code or
// image extension alone, and never follow a supplier redirect.
const verifyPhoto=unstable_cache(async(image:string)=>{
 if(!supplierImage(image))return null;
 const limit=2_000_000;
 const res=await fetch(image,{redirect:"manual",signal:AbortSignal.timeout(3500),cache:"no-store"});
 const reader=res.body?.getReader();
 if(!reader)return null;
 try{
  const mime=res.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if(res.status!==200||!mime||!["image/jpeg","image/png","image/webp"].includes(mime)||Number(res.headers.get("content-length"))>limit)return null;
  const chunks:Uint8Array[]=[];
  let length=0;
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   length+=value.byteLength;
   if(length>limit)return null;
   chunks.push(value);
  }
  const bytes=new Uint8Array(length);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const header=inspectImage(bytes,limit,16_000_000);
  if(header.mime!==mime||header.width<280||header.height<280)return null;
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).join(".");
 }finally{await reader.cancel().catch(()=>{});}
},["visual-sight-photo-v2"],{revalidate:86400});

type Inventory={rows:readonly SupplierAttraction[];products:readonly SupplierProduct[]};
const flightInventory=unstable_cache(async(city:string,country:string):Promise<Inventory>=>{
 const rows=await getSupplierAttractions(city,country,8);
 const tours=await getSupplierCatalog({city,currency:"USD"},"/tours",country);
 const activities=await getSupplierCatalog({city,currency:"USD"},"/activities",country);
 const products=[...tours.items,...activities.items];
 if(!rows.length&&!products.length)throw Error("No verified sights");
 return {rows,products};
},["arrival-inventory-v2"],{revalidate:604800});

export async function prepareSights(city:string,countryCode:string|null,inventory?:Inventory){
 const name=cleanLinkPlace(city,80),code=cleanLinkCountry(countryCode);
 if(!name||!code)return [];
 const country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(code);
 if(!country||!cleanLinkPlace(country,100))return [];
 const identity=destinationSupplierIdentity(name,country);
 const {rows,products}=inventory??await flightInventory(identity.city,identity.country||country);
 const candidates:SightCandidate[]=rows.filter(row=>matchesDestinationSupplierCity(identity,row.city)&&supplierImage(row.image)&&cleanLinkPlace(row.name,160)).map(row=>({id:"sight-"+row.id,title:row.name,city:name,country,image:row.image!,category:"Sightseeing"}));
 candidates.push(...products.filter(row=>matchesDestinationSupplierCity(identity,row.city)&&supplierImage(row.image)&&cleanLinkPlace(row.title,160)).slice(0,8).map(row=>({id:"tour-"+row.id,title:row.title,city:name,country,image:row.image,category:row.kind==="audio-tour"?"Audio tour":"Attraction"})));
 const images=[...new Set(candidates.map(row=>row.image))].slice(0,8);
 const hashes=await Promise.all(images.map(image=>verifyPhoto(image).catch(()=>null)));
 const verified=new Set(images.filter((_,i)=>hashes[i]&&hashes.indexOf(hashes[i])===i));
 return selectSightCards(candidates,name,country,verified).map(row=>({...row,href:visualPartnerHref(experienceRegion(code)==="asia"?"klook":"guide",name,country,row.title)}));
}

type Props={flight?:boolean;art?:React.ReactNode[];city:string;countryCode:string|null;prepared?:Awaited<ReturnType<typeof prepareSights>>};
export default async function DestinationVisualModules({city,countryCode,prepared,flight,art}:Props){
 const name=cleanLinkPlace(city,80),code=cleanLinkCountry(countryCode);
 if(!name||!code)return null;
 const country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(code);
 if(!country||!cleanLinkPlace(country,100))return null;
 const cards=prepared??await prepareSights(name,code).catch(()=>[]);
 const banners=destinationBanners(name,country,code);
 return <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6 py-5" data-destination-visual-city={name}>
  {cards.length?<DestinationSightCarousel flight={flight} key={code+":"+name} city={name} cards={cards}/>:
   !flight&&<p className="text-sm text-[var(--text-soft)]">No verified sightseeing photos for {name} yet. Explore local options below.</p>}
  {banners.length>0&&<section aria-label="Destination travel offers" className="min-w-0">
   <h2 className="mb-3 text-xl font-semibold">Explore more in {name}</h2>
   <div className="grid min-w-0 gap-3 sm:grid-cols-2">
    {banners.map((b,index)=><a key={b.href} href={b.href} target="_blank" rel="noopener noreferrer sponsored" className={flight?("gth-glass group grid min-w-0 items-stretch rounded-2xl border border-[var(--border)] text-[var(--text)] hover:border-[var(--gold)] "+(art?.[index]?"grid-cols-[3fr_2fr]":"grid-cols-1")):"gth-glass flex min-h-36 min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 text-[var(--text)] hover:border-[var(--gold)]"}>
     {flight?<><span className="flex min-w-0 flex-col justify-center gap-2 p-4 sm:p-5">
      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">{b.category}</span>
      <strong className="break-words text-xl leading-tight md:text-2xl">{index?"City highlights":b.title}</strong>
      <span className="text-sm text-[var(--text-soft)]">{index?"Find guided walks and local landmarks.":"Discover tickets and experiences."}</span>
      <span className="gth-btn-gold mt-1 self-start">Explore →</span>
     </span>{art?.[index]}</>:<><span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">{b.category}</span>
     <span className="mt-2 text-xl font-bold">{b.title}</span><span className="mt-1 text-sm text-[var(--text-soft)]">{b.description}</span><span className="mt-3 text-sm font-semibold text-[var(--gold)]">Explore options →</span></>}
    </a>)}
   </div>{!flight&&<p className="mt-2 text-xs text-[var(--text-soft)]">Eligible bookings may earn a commission. Check current terms with the booking provider.</p>}
  </section>}
 </div>;
}
