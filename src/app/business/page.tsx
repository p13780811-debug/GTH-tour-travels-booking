import type {Metadata} from "next";
import {SITE_CONFIG} from "@/lib/site-config";
import ServiceShortcuts from "@/components/home/ServiceShortcuts";
import BusinessDesk from "./BusinessDesk";

export const metadata:Metadata={
  title:"Business software for property, bids and travel | GTH PRO",
  description:"Organise Mumbai inventory, worldwide tenders and travel quotations in private workspaces.",
  alternates:{canonical:"/business"},
  robots:{index:false,follow:true},
};
export default function Business(){
  return <main className="gth-container min-h-screen px-4 py-16 text-[var(--text)]">
    <div className="mx-auto max-w-6xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--text-soft)]">GTH PRO Business · Pilot</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">Your working day, in one place</h1>
      <p className="mt-4 max-w-2xl leading-7">Keep track of your next property follow-up, bid deadline or trip quote. Start free, without signing in.</p>
      <ServiceShortcuts business/>
      <BusinessDesk support={SITE_CONFIG.supportEmail}/>

    </div>
  </main>;
}
