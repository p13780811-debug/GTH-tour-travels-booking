import type {LicensedPhoto} from "@/lib/media/mediaRegistry";

export default function DiscoveryPhotoCredit({photo}:{photo:LicensedPhoto}){
 return <span className="text-[10px] leading-4 text-[var(--text-soft)]">
  Photo: <a className="underline" href={photo.sourcePage} target="_blank" rel="noopener noreferrer nofollow">{photo.author}</a>
  {" · "}<a className="underline" href={photo.licenseUrl} target="_blank" rel="noopener noreferrer nofollow">{photo.license}</a>
  {" · "+photo.modifications}
 </span>;
}
