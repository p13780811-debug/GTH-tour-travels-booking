import {withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {selectArrivalPhotos} from "@/lib/flights/arrival-photos";
import Image from "next/image";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";

export function flightMedia(hero:string,airport?:{city:string;countryCode:string;code:string}|null){
 const session=withDestinationPhotoOriginals(createMediaResolverSession([hero]));
 const selected=selectArrivalPhotos(session,airport);
 const art=selected.offers.map((item,index)=>item?<span key={"arrival-offer-"+index} className="relative grid min-h-44 min-w-0 overflow-hidden rounded-r-2xl bg-[var(--bg-soft)]">
  <Image src={item.url} fill unoptimized alt={item.alt} title={item.credit?[item.credit.subject,item.credit.author,item.credit.license].join(" · "):undefined}
   sizes="(max-width: 640px) 40vw, 25vw" className="object-cover"/>
 </span>:null);
 const tour=selected.tour?<figure className="-mx-4 -mt-4 mb-1 min-w-0 overflow-hidden rounded-t-2xl">
  <Image src={selected.tour.url} alt={selected.tour.alt} width={960} height={540} unoptimized
   title={selected.tour.credit?[selected.tour.credit.subject,selected.tour.credit.author,selected.tour.credit.license].join(" · "):undefined}
   className="h-28 w-full object-cover"/>
  {selected.tour.representative&&<figcaption className="px-3 py-1 text-xs text-[var(--text-soft)]">Tour category photograph</figcaption>}
 </figure>:null;
 function photo(category:"flights"|"transfers"|"cars"|"train"){
  const media=session.resolveFor(category,{category,slug:"flight-arrival-"+category});
  if(!media)return null;
  return <Image src={media.url} alt="" unoptimized width={960} height={540}
   title={media.credit&&[media.credit.subject,media.credit.author,media.credit.license].join(" · ")}
   className={category==="flights"?"h-16 w-20 shrink-0 rounded-xl object-cover":"-mx-4 -mt-4 mb-1 h-28 w-[calc(100%+2rem)] max-w-none object-cover"}/>;
 }
 return {session,art,thumbnail:photo("flights"),banners:{transfers:photo("transfers"),cars:photo("cars"),train:photo("train"),tours:tour}};
}
