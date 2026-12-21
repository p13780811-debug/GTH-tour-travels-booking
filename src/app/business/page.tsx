import type {Metadata} from "next";
import {SITE_CONFIG} from "@/lib/site-config";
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
      <p className="mt-4 max-w-2xl leading-7">Keep track of your next property follow-up, bid deadline or trip quote. Each desk starts free with five private records.</p>
      <BusinessDesk/>
      <footer className="mt-10 border-t border-[var(--border)] pt-5 text-sm">
        <a className="underline" href={`mailto:${SITE_CONFIG.supportEmail}?subject=GTH%20Business%20pilot%20demo`}>Request a personal demo</a>
        <p className="mt-3">Use references instead of personal details. Records stay in your account until you delete them. For billing questions or account removal, contact support.</p>
      </footer>
    </div>
  </main>;
}
