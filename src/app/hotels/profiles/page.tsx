import type {Metadata} from "next";
import {Suspense} from "react";
import HotelOptionSelector from "@/components/hotel/HotelOptionSelector";
export const metadata:Metadata={title:"Destination hotel profiles | GTH PRO",robots:{index:false,follow:true}};
export default function HotelProfilesPage(){
 return <main className="mx-auto max-w-7xl min-w-0 space-y-4 px-4 py-6 text-[var(--text)] sm:px-6">
  <h1 className="text-2xl font-semibold">Explore hotels by destination</h1>
  <p className="text-sm text-[var(--text-soft)]">Choose your actual stay dates and guests. Browse property profiles before checking rooms and prices on the secure booking site.</p>
  <Suspense fallback={<p role="status">Loading hotel search…</p>}><HotelOptionSelector profileMode/></Suspense>
 </main>;
}
