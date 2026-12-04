import { NextResponse } from "next/server";
import { legacyAffiliateDestinations } from "@/data/affiliateLinks";
import { contextualHotelHref, contextualTourHref } from "@/lib/router/deepLinkFactory";

export const dynamic = "force-dynamic";
export async function GET(req:Request,context:{params:Promise<{slug:string}>}){
 const {slug}=await context.params;
 const item=Object.hasOwn(legacyAffiliateDestinations,slug)?legacyAffiliateDestinations[slug as keyof typeof legacyAffiliateDestinations]:null;
 const target=item?(item.service==="hotels"?contextualHotelHref({city:item.city,country:item.country}):contextualTourHref({city:item.city})):null;
 const response=NextResponse.redirect(new URL(target??"/",req.url),303);
 response.headers.set("Cache-Control","private, no-store");
 response.headers.set("Referrer-Policy","no-referrer");
 response.headers.set("X-Robots-Tag","noindex, nofollow");
 return response;
}
