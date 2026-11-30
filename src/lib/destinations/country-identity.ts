import {destinationDetailHref} from "./detail-link";
import {validatedCountry} from "./country";
/** Display geography may be inferred; database filter identity must not be. */
export function storedDestinationHref(slug:string,storedCountry:string|null):string{
 return destinationDetailHref({slug,country:validatedCountry(storedCountry)||null});
}
