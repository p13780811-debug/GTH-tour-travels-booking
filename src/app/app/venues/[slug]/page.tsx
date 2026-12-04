import {notFound,redirect} from "next/navigation";
import {findStadium} from "@/lib/travel/stadiums";

/** Existing shared venue links retain their exact reviewed catalogue identity. */
export default async function AppVenue({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(!findStadium(slug))notFound();
 redirect("/app/services/stadiums?"+new URLSearchParams({venue:slug})+"#venue-guide");
}
