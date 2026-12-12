import "server-only";
import {unstable_cache} from "next/cache";
import {cleanLinkCountry,cleanLinkPlace} from "@/lib/router/deepLinkFactory";
import {getSupplierAttractions,getSupplierCatalog} from "@/lib/tours/supplier-catalog";
import {supplierImage} from "@/lib/tours/supplier-products";
import {destinationSupplierIdentity,matchesDestinationSupplierCity} from "@/lib/tours/destination-supplier-identity";
import {selectSightCards,experienceRegion,type SightCandidate} from "@/lib/travel/destination-visual-policy.mjs";
import {destinationBanners,visualPartnerHref} from "@/lib/travel/partner-banners";
import DestinationSightCarousel from "./DestinationSightCarousel";

const verifyPhoto=unstable_cache(async(image:string)=>{
 if(!supplierImage(image))return false;
 try{
  const res=await fetch(image,{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(2200),cache:"no-store"});
  return res.status===200&&/^image\/(jpeg|png|webp)(?:;|$)/i.test(res.headers.get("content-type")||"");
 }catch{return false;}
},["visual-sight-photo-v1"],{revalidate:86400});

export default async function DestinationVisualModules({city,countryCode}:{city:string;countryCode:string|null}){
 const name=cleanLinkPlace(city,80),code=cleanLinkCountry(countryCode);
 if(!name||!code)return null;
 let country:string;
 try{country=new Intl.DisplayNames(["en"],{type:"region",fallback:"none"}).of(code)||"";}catch{return null;}
 if(!country||!cleanLinkPlace(country,100))return null;
 const identity=destinationSupplierIdentity(name,country);
 const [rows,tours]=await Promise.all([getSupplierAttractions(identity.city,identity.country||country),getSupplierCatalog({city:identity.city,currency:"USD"},"/tours",identity.country||country)]);
 const candidates:SightCandidate[]=rows.filter(row=>matchesDestinationSupplierCity(identity,row.city)&&supplierImage(row.image)&&cleanLinkPlace(row.name,160)).map(row=>({id:"sight-"+row.id,title:row.name,city:name,country,image:row.image!,category:"Sightseeing"}));
 candidates.push(...tours.items.filter(row=>matchesDestinationSupplierCity(identity,row.city)&&supplierImage(row.image)&&cleanLinkPlace(row.title,160)).slice(0,8).map(row=>({id:"tour-"+row.id,title:row.title,city:name,country,image:row.image,category:"Audio tour"})));
 const images=[...new Set(candidates.map(row=>row.image))].slice(0,8);
 const checks=await Promise.all(images.map(async image=>({image,ok:await verifyPhoto(image).catch(()=>false)})));
 const verified=new Set(checks.filter(x=>x.ok).map(x=>x.image));
 const cards=selectSightCards(candidates,name,country,verified).map(row=>({...row,href:visualPartnerHref(experienceRegion(code)==="asia"?"klook":"guide",name,country,row.title)}));
 const banners=destinationBanners(name,country,code);
 return <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6 py-5" data-destination-visual-city={name}>
  <DestinationSightCarousel key={code+":"+name} city={name} cards={cards}/>
  {banners.length>0&&<section aria-label="Destination travel offers" className="min-w-0">
   <h2 className="mb-3 text-xl font-semibold">Explore more in {name}</h2>
   <div className="grid min-w-0 gap-3 sm:grid-cols-2">
    {banners.map(b=><a key={b.href} href={b.href} target="_blank" rel="noopener noreferrer sponsored" className="gth-glass flex min-h-36 min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 text-[var(--text)] hover:border-[var(--gold)]">
     <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">{b.category}</span>
     <span className="mt-2 text-xl font-bold">{b.title}</span><span className="mt-1 text-sm text-[var(--text-soft)]">{b.description}</span><span className="mt-3 text-sm font-semibold text-[var(--gold)]">Explore options →</span>
    </a>)}
   </div><p className="mt-2 text-xs text-[var(--text-soft)]">Eligible bookings may earn a commission. Check current terms with the booking provider.</p>
  </section>}
 </div>;
}
