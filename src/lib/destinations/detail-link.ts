import {validatedCountry} from "./country";
/**
 * Keep a city's exact country when moving from a worldwide or country list
 * into its detail page. Duplicate slugs across distinct countries are legal
 * in public.destinations and must never silently resolve to another territory.
 */
export type DestinationLinkTarget=Readonly<{slug:string;country:string|null;storedCountry?:string|null}>;
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function destinationDetailHref({slug,country,storedCountry}:DestinationLinkTarget):string {
  if(typeof slug!=="string"||slug.length>140||!SLUG.test(slug)){
    return "/destinations#discover";
  }
  const base="/destinations/"+encodeURIComponent(slug);
  // A database row can carry a missing country even when its editorial label is known.
  // Never use inferred geography as an exact database lookup filter.
  const exactCountry=validatedCountry(storedCountry===undefined?country:storedCountry);
  return exactCountry ? base+"?country="+encodeURIComponent(exactCountry) : base;
}
