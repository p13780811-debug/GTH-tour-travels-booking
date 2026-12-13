import Image from "next/image";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";

export function flightMedia(hero:string){
 const session=createMediaResolverSession([hero]);
 function photo(category:"flights"|"transfers"|"cars"|"train"){
  const media=session.resolveFor(category,{category,slug:"flight-arrival-"+category});
  if(!media)return null;
  return <Image src={media.url} alt="" unoptimized width={960} height={540}
   title={media.credit&&[media.credit.subject,media.credit.author,media.credit.license].join(" · ")}
   className={category==="flights"?"h-16 w-20 shrink-0 rounded-xl object-cover":"-mx-4 -mt-4 mb-1 h-28 w-[calc(100%+2rem)] max-w-none object-cover"}/>;
 }
 return {session,thumbnail:photo("flights"),banners:{transfers:photo("transfers"),cars:photo("cars"),train:photo("train")}};
}
