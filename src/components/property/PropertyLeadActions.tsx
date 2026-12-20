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
        aria-label={`Request Price Sheet & Site Visit for ${property.title}`}
        onClick={() => setIntent("site_visit")}>
        <MessageSquare size={14} />Request Price Sheet &amp; Site Visit
        {compact && <ArrowUpRight size={13} />}
      </button>
      <><button type="button" className={`gth-btn ${button}`} onClick={() => setIntent("brochure_download")}><CalendarDays size={14} />Request brochure</button></>
      {!compact && <>
        <button type="button" className={`gth-btn ${button}`} onClick={() => setIntent("pricing_enquiry")}><FileText size={14} />Request price breakup</button>
      </>}
    </div>
    {intent && <LeadModal property={property} initialIntent={intent} onClose={() => setIntent(null)} />}
  </>
}
