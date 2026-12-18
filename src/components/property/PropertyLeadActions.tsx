"use client"
import { useState } from "react"
import { ArrowUpRight, CalendarDays, FileText, MessageSquare } from "lucide-react"
import type { LeadIntent, PropertyLeadTarget } from "@/lib/real-estate/buyer-leads"
import LeadModal from "./LeadModal"

export default function PropertyLeadActions({ property, compact = false }: { property: PropertyLeadTarget; compact?: boolean }) {
  const [intent, setIntent] = useState<LeadIntent | null>(null)
  const button = "inline-flex items-center justify-center gap-2 max-w-full whitespace-normal text-center"
  return <>
    <div className={`my-4 flex flex-wrap gap-2 ${compact ? "mt-2" : ""}`}>
      <button type="button" className={`gth-btn gth-btn-gold ${button} ${compact ? "w-full" : ""}`}
        aria-label={`Request Brochure & Price Sheet for ${property.title}`}
        onClick={() => setIntent("brochure_download")}>
        <MessageSquare size={14} />Request Brochure &amp; Price Sheet
        {compact && <ArrowUpRight size={13} />}
      </button>
      <><button type="button" className={`gth-btn ${button}`} onClick={() => setIntent("site_visit")}><CalendarDays size={14} />Book Site Visit</button></>
      {!compact && <>
        <button type="button" className={`gth-btn ${button}`} onClick={() => setIntent("pricing_enquiry")}><FileText size={14} />Request price breakup</button>
      </>}
    </div>
    {intent && <LeadModal property={property} initialIntent={intent} onClose={() => setIntent(null)} />}
  </>
}
