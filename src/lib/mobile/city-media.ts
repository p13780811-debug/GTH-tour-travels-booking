/** Generated local city photography map. */
import cityPhotos from "./city-photos.json";
export function appCityImage(source:string):string{return (cityPhotos as Readonly<Record<string,string>>)[source]||source;}
