import Link from "next/link";
import Image from "next/image";
import {BookOpen,ArrowRight,MapPin} from "lucide-react";
import TourCarousel from "@/components/tours/TourCarousel";
import {discoveryRows,guideBySlug} from "@/lib/travel/guideCatalog";
import type {CountryCount} from "@/lib/travel/osmAttractions";
import type {ApprovedGuideMedia} from "@/lib/travel/guideMedia";
import {createMediaResolverSession,type MediaResolverSession} from "@/lib/media/mediaFactory";
import {claimDestinationPhoto,destinationPhotoPath,validDestinationPhoto} from "@/lib/media/destinationPhotoPool";
import destinationManifest from "../../../public/images/destinations/attribution.json";
import {guideCommonsFile,reviewedGuideRailPhoto} from "@/lib/travel/guideRailPhotos";

const reservedLocalOriginals=destinationManifest.assets.filter(validDestinationPhoto)\n .map(row=>guideCommonsFile(row.sourcePage)).filter((file):file is string=>file!==null);\n\n/** Four discoverable rails; never invent attraction counts or imagery. */
export default function GuideDiscoveryRails({media,countries=[],mediaSession=createMediaResolverSession()}:{media:Map<string,ApprovedGuideMedia>;countries?:CountryCount[];mediaSession?:MediaResolverSession}){
 // Reserve local originals up front, so a Commons thumbnail cannot also appear\n // when the same photograph is claimed as a local crop elsewhere on the page.\n const usedSources=new Set(reservedLocalOriginals);
 const counts=new Map(countries.map(item=>[item.country_code,Number(item.records)||0]));
 return <section className="mx-auto max-w-7xl space-y-9 px-4 py-10 sm:px-6" aria-label="Destination guide collections">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-soft)]">Discover · Plan · Book</p>
    <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Explore practical destination guides</h2>
    <p className="mt-2 max-w-3xl text-sm text-[var(--text-soft)]">Editorial travel planning and community-mapped source records are shown separately. Photo rights and content reviews control search indexing.</p>
   </div>
   <Link href="/guides" className="inline-flex min-h-11 items-center gap-2 text-sm underline">All travel guides <ArrowRight size={15}/></Link>
  </div>
  {discoveryRows.map(row=><div key={row.title}>
   <div className="mb-2"><h3 className="text-xl font-semibold">{row.title}</h3><p className="mt-1 text-xs text-[var(--text-soft)]">{row.description}</p></div>
   <TourCarousel label={row.title+" destination cards"}>
    {[...row.slugs].sort((a,b)=>{
      const first=guideBySlug(a),second=guideBySlug(b);
      const delta=(second?counts.get(second.countryCode)||0:0)-(first?counts.get(first.countryCode)||0:0);
      return delta||row.slugs.findIndex(item=>item===a)-row.slugs.findIndex(item=>item===b);
    }).map(slug=>{
     const item=guideBySlug(slug);if(!item)return null;
     const slot="guide:"+row.title+":"+slug;
     const stored=item.city?claimDestinationPhoto(mediaSession,slot+":pool",{countryCode:item.countryCode,city:item.city}):null;
     // Published rights alone are not proof of the photo's location.
     const prior=stored?null:reviewedGuideRailPhoto(item,media.get(slug));
     const legacy=prior&&!usedSources.has(prior.file)&&mediaSession.claimExisting(slot+":legacy",[prior.photo.image_url])?prior.photo:null;
     if(legacy&&prior)usedSources.add(prior.file);
     const picture=stored?{image_url:destinationPhotoPath(stored),width:stored.width,height:stored.height,alt_text:stored.subject,
       source_page:stored.sourcePage,attribution_text:stored.author,license_url:stored.licenseUrl,license_type:stored.license,modifications:stored.modifications}:legacy?{...legacy,modifications:"Responsive display crop; original unchanged"}:null;

     const count=counts.get(item.countryCode)||0;
     return <article key={slug} className="flex w-[230px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] sm:w-[275px]">
      {picture&&<div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg)]">
       <Image src={picture.image_url} width={picture.width} height={picture.height} alt={picture.alt_text} sizes="(max-width: 640px) 230px, 275px" className="h-full w-full object-cover" loading="lazy"/>
       <span className="absolute bottom-2 left-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-semibold">{item.kind==="country"?"Country":"Destination"} guide</span>
      </div>}
      <div className="flex flex-1 flex-col p-4">
       <h4 className="text-lg font-bold">{item.name}</h4>
       <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--text-soft)]">{item.summary}</p>
       <p className="mt-3 flex items-center gap-1 text-[11px] text-[var(--text-soft)]"><MapPin size={12}/>{count?(item.kind==="country"?"Imported places: ":"Country directory: ")+count.toLocaleString("en-IN"):"Import in progress — browse when available"}</p>
       <div className="mt-auto flex flex-wrap gap-x-3 gap-y-2 pt-4 text-xs">
        <Link href={"/guides/"+item.slug} className="inline-flex items-center gap-1 font-semibold underline"><BookOpen size={13}/> Explore guide</Link>
        <Link href={"/attractions?country="+item.countryCode} className="underline">Browse mapped places</Link>
        <Link href={item.city?"/hotels?view=booking&city="+encodeURIComponent(item.city):"/hotels"} className="underline">Find hotels</Link>
        <Link href="/ai-trip" className="underline">Plan trip</Link>
       </div>
       {picture&&<p className="mt-3 text-[10px] leading-4 text-[var(--text-soft)]">
        Photo: <a href={picture.source_page} target="_blank" rel="noopener noreferrer nofollow" className="underline">{picture.attribution_text}</a>{" · "}
        <a href={picture.license_url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{picture.license_type}</a>{" · "}{picture.modifications}
       </p>}
      </div>
     </article>;
    })}
   </TourCarousel>
  </div>)}
 </section>;
}
