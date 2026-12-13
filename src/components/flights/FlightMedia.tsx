import {Compass,Landmark} from "lucide-react";
import {resolveLocationPhoto} from "@/lib/media/locationMedia";
import {claimDestinationPhoto,destinationPhotoPath,withDestinationPhotoOriginals} from "@/lib/media/destinationPhotoPool";
import {FLIGHT_DESTINATIONS} from "@/lib/travel/travel-editorial";
import Image from "next/image";
import {createMediaResolverSession} from "@/lib/media/mediaFactory";

export function flightMedia(hero:string,airport?:{city:string;countryCode:string;code:string}|null){
 const session=withDestinationPhotoOriginals(createMediaResolverSession([hero]));
 const art=[Compass,Landmark].map((Icon,index)=>{
  if(!airport?.city)return null;
  const {city,countryCode}=airport;
  const slot="arrival-offer-"+index;
  const local=resolveLocationPhoto(session,slot+"-city",{city,country:countryCode});
  const destination=local?null:claimDestinationPhoto(session,slot+"-guide",{city,countryCode});
  const editorial=FLIGHT_DESTINATIONS.find(item=>item.airport===airport.code&&item.countryCode===countryCode&&item.city===city);
  const src=local?.url??(destination?destinationPhotoPath(destination):session.claimExisting(slot,[editorial?.image]));
  const credit=local?.credit??destination;
  return <span key={slot} className="relative grid min-h-44 min-w-0 place-items-center overflow-hidden bg-[var(--bg-soft)] text-[var(--gold)]">
   {src?<Image src={src} fill unoptimized alt="" title={credit?[credit.subject,credit.author,credit.license].join(" · "):undefined}
    className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"/>:
    <Icon size={68} strokeWidth={1.25} aria-hidden="true"/>}
  </span>;
 });
 function photo(category:"flights"|"transfers"|"cars"|"train"){
  const media=session.resolveFor(category,{category,slug:"flight-arrival-"+category});
  if(!media)return null;
  return <Image src={media.url} alt="" unoptimized width={960} height={540}
   title={media.credit&&[media.credit.subject,media.credit.author,media.credit.license].join(" · ")}
   className={category==="flights"?"h-16 w-20 shrink-0 rounded-xl object-cover":"-mx-4 -mt-4 mb-1 h-28 w-[calc(100%+2rem)] max-w-none object-cover"}/>;
 }
 return {session,art,thumbnail:photo("flights"),banners:{transfers:photo("transfers"),cars:photo("cars"),train:photo("train")}};
}
