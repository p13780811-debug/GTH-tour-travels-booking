import {createMediaResolverSession,type MediaResolverSession,type MediaSelection} from "./mediaFactory";
import {approvedTransportPhotos} from "./mediaRegistry";
import {destinationGeography} from "@/lib/destinations/geography";
import {destinationCountryCode} from "@/lib/destinations/ecosystem";
import {destinationImageForSlug} from "@/data/destinations";
import {destinationVisual,isIllustrativeVisual} from "@/lib/destinations/visual-media";
import {appCityImage} from "@/lib/mobile/city-media";
import {approvedLocationPhotos,locationPhotoCandidates,resolveLocationPhoto} from "./locationMedia";

/** Existing editorial photographs remain editorial: the asset index establishes
 * identity/existence, not a new supplier endorsement or a new rights approval. */
export function appCityPhoto(city:string,country:string):string|null{
 const reviewed=locationPhotoCandidates({city,country})[0];if(reviewed)return reviewed.path;
 const slug=city.normalize("NFKC").trim().toLocaleLowerCase("en").replace(/\s+/g,"-");
 if(destinationCountryCode(destinationGeography(slug).country)!==country)return null;
 const source=destinationImageForSlug(slug),checked=destinationVisual(slug,country,source);
 return !isIllustrativeVisual(checked)?appCityImage(checked):null;
}
export function claimAppCityPhoto(session:MediaResolverSession,slot:string,city:string,country:string):string|null{
 const reviewed=resolveLocationPhoto(session,slot+":licensed",{city,country});
 return reviewed?.url??session.claimExisting(slot+":editorial",[appCityPhoto(city,country)]);
}
const homePhotograph=approvedTransportPhotos.find(photo=>photo.category==="flights")!;
export const APP_HOME_PHOTO="/images/transport/"+homePhotograph.file;
export const APP_HOME_MEDIA:MediaSelection={url:APP_HOME_PHOTO,identity:homePhotograph.sha256,kind:"licensed-editorial",alt:homePhotograph.subject,credit:homePhotograph};
/** Attribution can be displayed wherever an approved static photo appears. */
export function appPhotoSelection(url:string|null):MediaSelection|null{
 if(!url)return null;
 const location=approvedLocationPhotos.find(p=>p.path===url);
 const topic=approvedTransportPhotos.find(p=>url==="/images/transport/"+p.file);
 const photo=location||topic;
 return photo?{url,identity:photo.sha256,kind:"licensed-editorial",alt:photo.subject,credit:photo}:null;
}
export function appExistingPhoto(source:string):string|null{
 if(appPhotoSelection(source))return source;
 const match=/^\/images\/(?:cities|app)\/([a-z0-9-]+?)(?:-420)?\.(?:jpg|webp)$/.exec(source);
 if(!match)return null;
 const slug=match[1],country=destinationCountryCode(destinationGeography(slug).country);
 return country?appCityPhoto(slug.replaceAll("-"," "),country):null;
}
/** A module banner represents its category, never a particular available offer. */
export function appModulePhoto(module:string,source:string):MediaSelection|null{
 const session=createMediaResolverSession(),name=module.toLocaleLowerCase("en");
 if(/destination/.test(name)){
  // Reserve the city-card source: the banner uses a distinct Louvre photo.
  const url=locationPhotoCandidates({city:"Paris",country:"FR"})[1]?.path;
  return appPhotoSelection(url??null);
 }
 const category=/flight|package|travel deals/.test(name)?"flights":/train/.test(name)?"train":/bus/.test(name)?"bus":/ferry/.test(name)?"ferry":/cruise/.test(name)?"cruises":/car rental/.test(name)?"cars":/transport|transfer/.test(name)?"transfers":/property|properties|real estate|project|broker/.test(name)?"property":/tender/.test(name)?"tender":/hotel|stay/.test(name)?"hotel":/insurance|protection/.test(name)?"insurance":/tour|activit|experience/.test(name)?"tour":null;
 return category?session.resolveFor("hero",{slug:"app-"+name,category,scope:"app"}):null;
}

/** Allocate every editorial slot once for a complete dashboard render. */
export function appDashboardPhotos(includeJourneys=false){
 const session=createMediaResolverSession([APP_HOME_PHOTO]);
 const category=(slot:string,category:Parameters<typeof session.resolveFor>[1]["category"])=>session.resolveFor(slot,{slug:slot,category,scope:"app"});
 const event=(slot:string)=>resolveLocationPhoto(session,slot,{city:"Barcelona",country:"ES",venue:"camp-nou"});
 const journeys=includeJourneys?{travel:category("journey:travel","flights"),property:category("journey:property","property"),tender:category("journey:tender","tender"),tickets:event("journey:tickets")}:{};
 const promotions={stay:category("promotion:stay","hotel"),deals:category("promotion:deals","tour"),fly:category("promotion:fly","flights"),property:category("promotion:property","property"),tender:category("promotion:tender","tender"),tickets:event("promotion:tickets")};
 return {journeys,promotions};
}

/** One media allocation for the app planner's inspiration, form and results. */
export function appPackagePhotos(destinations:readonly {airport:string;city:string;code:string}[],services:readonly {id:string}[],plan:{city:string;trip:{country:string}}|null){
 const hero=appModulePhoto("Travel packages","");
 const session=createMediaResolverSession(hero?[hero.url]:[]);
 const presets=Object.fromEntries(destinations.map(place=>[place.airport,appPhotoSelection(claimAppCityPhoto(session,"preset:"+place.airport,place.city,place.code))]));
 const service=(slot:string,id:string)=>session.resolveFor(slot,{slug:slot,category:id==="flight"?"flights":id==="hotel"?"hotel":id==="experience"?"tour":"transfers",scope:"app"});
 const form=Object.fromEntries(services.map(item=>[item.id,service("form:"+item.id,item.id)]));
 const result=plan?appPhotoSelection(claimAppCityPhoto(session,"result:city",plan.city,plan.trip.country)):null;
 const legs=plan?Object.fromEntries(services.map(item=>[item.id,service("result:"+item.id,item.id)])):{};
 return {presets,form,result,legs,credits:[...Object.values(presets),...Object.values(form),result,...Object.values(legs)]};
}
