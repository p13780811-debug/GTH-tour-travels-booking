import type {ApprovedGuideMedia} from "./guideMedia";
import type {DestinationGuide} from "./guideCatalog";

// Existing published photos independently matched to their Commons original
// and the exact editorial subject. A country card may describe a named place
// in that country; it may not inherit the image of a city card on the page.
const reviews: Readonly<Record<string, {country: string; city: string | null; directory: string; file: string; subject: string}>> = {
 india: {country:"IN",city:null,directory:"a/ab",file:"Hawa_Mahal_in_Jaipur_India.jpg",subject:"Hawa Mahal in Jaipur, Rajasthan, India, seen from behind"},
 france: {country:"FR",city:null,directory:"5/52",file:"France_Provence_lavender_fields.jpg",subject:"Lavender fields in Provence, France"},
 australia: {country:"AU",city:null,directory:"c/c7",file:"Katoomba_(AU),_Scenic_World,_Scenic_Skyway_--_2019_--_1919.jpg",subject:"Scenic Skyway above cliffs in Katoomba, New South Wales, Australia"},
 dubai: {country:"AE",city:"Dubai",directory:"3/3c",file:"Dubai_Marina_Night_View.jpg",subject:"Dubai Marina waterfront and buildings at night"},
 paris: {country:"FR",city:"Paris",directory:"2/2c",file:"Panorama_of_the_Paris_Skyline_4.jpg",subject:"Central Paris rooftops from the Tuileries Ferris wheel"},
 mumbai: {country:"IN",city:"Mumbai",directory:"f/fe",file:"Mumbai_Skyline_from_Elephanta_boat.jpg",subject:"Mumbai skyline and Gateway of India from a boat to Elephanta Island"},
 goa: {country:"IN",city:"Goa",directory:"b/ba",file:"Goa-sea-beach.jpg",subject:"Palm-lined coastline in Goa, India"},
};

function httpsUrl(value: string, host: string) {
 const url = new URL(value);
 if (url.protocol !== "https:" || url.host !== host || url.username || url.password || url.hash) return null;
 return url;
}

export function guideCommonsFile(value: string): string | null {
 try {
  const url = httpsUrl(value, "commons.wikimedia.org");
  const page = url && decodeURIComponent(url.pathname).replace(/ /g, "_");
  const prefix = "/wiki/File:";
  return page && page.startsWith(prefix) && !page.slice(prefix.length).includes("/") ? page.slice(prefix.length) : null;
 } catch {
  return null;
 }
}

/** The encoded filename, query string, generated widths, and local optimization
 * URLs must never create a second claim for the same original. */
export function reviewedGuideRailPhoto(
 guide: Pick<DestinationGuide, "slug" | "city" | "countryCode">,
 row: ApprovedGuideMedia | undefined,
) {
 if (!Object.hasOwn(reviews, guide.slug)) return null;
 const review = reviews[guide.slug];
 if (!row || row.guide_slug !== guide.slug || guide.countryCode !== review.country || guide.city !== review.city) return null;
 try {
  const image = httpsUrl(row.image_url, "upload.wikimedia.org");
  if (!image || guideCommonsFile(row.source_page) !== review.file) return null;
  const base = "/wikipedia/commons/";
  const original = review.directory + "/" + review.file;
  const imagePath = decodeURIComponent(image.pathname);
  if (imagePath !== base + original) {
   const thumbnailBase = base + "thumb/" + original + "/";
   if (!imagePath.startsWith(thumbnailBase) || !/^\d{2,5}px-/.test(imagePath.slice(thumbnailBase.length)) ||
    imagePath.slice(thumbnailBase.length).replace(/^\d{2,5}px-/, "") !== review.file) return null;
  }
  return {file: review.file, photo: {...row, alt_text: review.subject}};
 } catch {
  return null;
 }
}
