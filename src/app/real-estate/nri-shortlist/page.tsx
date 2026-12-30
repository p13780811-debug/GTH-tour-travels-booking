import Link from "next/link"
import NriTotalCost from "./NriTotalCost"
export const metadata={
 title:"Thane and Palava NRI ownership costs | GTH PRO",
 description:"Compare ownership costs using your own quotation and confirmed expenses.",
 alternates:{canonical:"/real-estate/nri-shortlist"}
}
export default function NriShortlist(){
 return <main className="gth-container mx-auto max-w-7xl px-4 py-10 text-[var(--text)]">
  <Link href="/real-estate" className="min-h-11 inline-flex items-center underline">Back to Real Estate</Link>
  <h1 className="text-3xl font-bold">Thane–Palava ownership costs</h1>
  <NriTotalCost/>
  <Link className="gth-btn mt-5 inline-flex" href="/real-estate/saved">My shortlist</Link>
 </main>
}
