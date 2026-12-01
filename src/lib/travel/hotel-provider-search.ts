import { contextualHotelHref } from "../router/deepLinkFactory.ts";
export type HotelStaySelection={name?:string;checkin?:string;checkout?:string;adults?:number;rooms?:number;currency?:string;locale?:string;country?:string};
export function hotelProviderSearchUrl(destination:string,stay:HotelStaySelection={}):string{
 return contextualHotelHref({city:destination,...stay})??"/hotels?view=booking&bookingError=invalid-stay";
}
