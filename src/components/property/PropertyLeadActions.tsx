"use client"
import { useEffect, useState } from "react"
import { ArrowUpRight, CalendarDays, FileText, MessageSquare } from "lucide-react"
import type { LeadIntent, PropertyLeadTarget } from "@/lib/real-estate/buyer-leads"
import LeadModal from "./LeadModal"

// Directory rows do not carry inventory counts. Batch sibling cards into one
// public read and leave sales actions absent unless a published unit exists.
const pending = new Map<number, Set<() => void>>()
async function checkPublishedUnits() {
  const batch = new Map(pending)
  pending.clear()
  try {
    const { supabase } = await import("@/lib/supabase")
    const { data, error } = await supabase.from("property_inventory")
      .select("project_id").eq("status", "published").in("project_id", [...batch.keys()])
      .abortSignal(AbortSignal.timeout(5000))
    if (!error && data) {
      for (const id of new Set(data.map(row => Number(row.project_id))))
        batch.get(id)?.forEach(show => show())
    }
  } catch { /* Research and claims remain available during outages. */ }
}

export default function PropertyLeadActions({ property, compact = false, inventoryKnown = false }: { property: PropertyLeadTarget; compact?: boolean; inventoryKnown?: boolean }) {
  const [intent, setIntent] = useState<LeadIntent | null>(null)
  const [publishedId, setPublishedId] = useState<number | null>(null)
  const id = Number(property.id)
  const needsCheck = compact && !inventoryKnown
  useEffect(() => {
    if (!needsCheck || !Number.isSafeInteger(id) || id <= 0) return
    if (!pending.size) queueMicrotask(checkPublishedUnits)
    const group = pending.get(id) ?? new Set<() => void>()
    const show = () => setPublishedId(id)
    group.add(show)
    pending.set(id, group)
    return () => { group.delete(show) }
  }, [id, needsCheck])
  if (needsCheck && publishedId !== id) return null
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
