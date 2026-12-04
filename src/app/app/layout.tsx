import {AppDisplayDocument} from "@/components/mobile/AppText";
import AppServiceUsage from "@/components/mobile/AppServiceUsage";
import AppConnectedServices from "@/components/mobile/AppConnectedServices";
import {Suspense} from "react";
import AppExperienceProvider from "@/components/mobile/AppExperienceProvider";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import type {Metadata} from "next";
export const metadata:Metadata={
 manifest:"/manifest.webmanifest",
 appleWebApp:{capable:true,title:"GTH PRO",statusBarStyle:"default"},
 icons:{icon:[{url:"/app-brand/icon-192.png",sizes:"192x192",type:"image/png"}],apple:[{url:"/app-brand/icon-180.png",sizes:"180x180",type:"image/png"}]},
 robots:{index:false,follow:false}
};
export default function AppLayout({children}:{children:React.ReactNode}){return <div className="gth-app font-sans tabular-nums min-h-dvh bg-[var(--bg)] text-[var(--text)]"><script id="gth-app-theme" dangerouslySetInnerHTML={{__html:'try{document.documentElement.classList.toggle("dark",localStorage.getItem("theme-mode")!=="day")}catch{}'}}/><AppDisplayDocument/><Suspense fallback={null}><AppServiceUsage/></Suspense><AppExperienceProvider countries={HOTEL_COUNTRIES}>{children}<AppConnectedServices/></AppExperienceProvider></div>;}
