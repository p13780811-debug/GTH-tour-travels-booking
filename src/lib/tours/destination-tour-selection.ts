import {distinctPickImage,isIllustrativeVisual} from "../destinations/visual-media";

type TourCard={id:string;title:string;href:string;image:string|null};
const titleKey=(title:string)=>title.normalize("NFKC").trim().replace(/\s+/g," ").toLocaleLowerCase("en");

/** Prefer distinct approved product photos before compact link-only products.
 * Inputs are already validated against the city and supplier contracts.
 * Do not manufacture products, photos, prices or additional provider requests. */
export function selectDestinationTourCards<T extends TourCard>(cards:readonly T[]):T[]{
 const photos:T[]=[],links:T[]=[];
 const ids=new Set<string>(),titles=new Set<string>(),hrefs=new Set<string>(),seenPhotos=new Set<string>();
 const eligible=(card:T)=>!ids.has(card.id)&&!titles.has(titleKey(card.title))&&!hrefs.has(card.href);
 const reserve=(card:T)=>{ids.add(card.id);titles.add(titleKey(card.title));hrefs.add(card.href);};
 for(const card of cards){
  if(!eligible(card)||!card.image||isIllustrativeVisual(card.image))continue;
  const photo=distinctPickImage(card.image,seenPhotos);
  if(!photo)continue;
  reserve(card);photos.push(card);
  if(photos.length===6)return photos;
 }
 for(const card of cards){
  if(!eligible(card))continue;
  reserve(card);links.push({...card,image:null});
  if(photos.length+links.length===6)break;
 }
 return [...photos,...links];
}
