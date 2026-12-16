import {approvedLocationPhotos,resolveLocationPhoto} from "../media/locationMedia";
import {claimDestinationPhoto,destinationPhotoPath} from "../media/destinationPhotoPool";
import type {MediaResolverSession} from "../media/mediaFactory";
import {FLIGHT_DESTINATIONS} from "../travel/travel-editorial";

type Airport={city:string;countryCode:string;code:string};
type ArrivalPhoto={url:string;alt:string;credit?:{subject:string;author:string;license:string};representative?:boolean};
const normalized=(s:string)=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");

/** One page-wide ledger, exact country/city first, then reviewed local landmarks.
 * No unrelated city, repeated original, live request or guessed filename. */
export function selectArrivalPhotos(session:MediaResolverSession,airport?:Airport|null){
 const empty={offers:[null,null] as (ArrivalPhoto|null)[],tour:null as ArrivalPhoto|null};
 if(!airport?.city||! /^[A-Z]{2}$/.test(airport.countryCode))return empty;
 const {city,countryCode}=airport;
 const landmarks=approvedLocationPhotos.filter(p=>p.entity.kind==="venue"&&p.entity.country===countryCode&&normalized(p.entity.city)===normalized(city));
 const editorial=FLIGHT_DESTINATIONS.find(item=>item.airport===airport.code&&item.countryCode===countryCode&&normalized(item.city)===normalized(city));
 function exact(slot:string):ArrivalPhoto|null{
  const local=resolveLocationPhoto(session,slot+"-city",{city,country:countryCode});
  if(local)return local;
  const guide=claimDestinationPhoto(session,slot+"-guide",{city,countryCode});
  if(guide)return {url:destinationPhotoPath(guide),alt:guide.subject,credit:guide};
  const landmarkPath=session.claimExisting(slot+"-landmark",landmarks.map(p=>p.path));
  const landmark=landmarks.find(p=>p.path===landmarkPath);
  if(landmark)return {url:landmark.path,alt:landmark.subject,credit:landmark};
  const legacy=session.claimExisting(slot+"-editorial",[editorial?.image]);
  return legacy?{url:legacy,alt:city+" travel inspiration"}:null;
 }
 const offers=[exact("arrival-offer-0"),exact("arrival-offer-1")];
 const localTour=exact("arrival-tour");
 const representative=localTour?null:session.resolveFor("arrival-tour-category",{category:"tour",scope:"app",slug:"arrival-tour-category"});
 return {offers,tour:localTour??(representative?{...representative,representative:true}:null)};
}
