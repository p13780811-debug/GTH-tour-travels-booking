"use client"
import {usePathname} from "next/navigation"
export default function EstateFooterScope({children}:{children:React.ReactNode}){
 const path=usePathname()
 if(path==="/real-estate/registry"||path?.startsWith("/real-estate/registry/")){
  return <footer className="gth-container flex gap-5 py-8 text-sm">
   <a href="/terms-and-conditions#property-information" className="underline">Registry limitations</a>
   <a href="/privacy-policy" className="underline">Privacy</a>
  </footer>
 }
 return <>{children}</>
}
