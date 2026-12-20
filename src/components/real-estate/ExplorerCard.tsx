"use client"
import InfraPulsePanel from "@/components/intelligence/InfraPulsePanel"
import HidePropertyButton from "./HidePropertyButton"
import Link from "next/link"
import {isPropertyVisualCard} from "@/app/real-estate/registry/explorer-presentation"
import { ArrowUpRight, BedDouble, Check, MapPin, Maximize, ShieldCheck, Sparkles } from "lucide-react"
import PropertyLeadActions from "@/components/property/PropertyLeadActions"
import { coverage, known, type ExplorerProperty } from "@/lib/real-estate/explorer"
import PropertyImage from "./PropertyImage"
import { projectPhoto } from "@/lib/property-media/published-media"
import SavePropertyButton from "./SavePropertyButton"
import styles from "./Explorer.module.css"
import ViralCardGenerator from "@/components/share/ViralCardGenerator"
import {displayCurrency,type InvestorCurrency,INR_PER_UNIT} from "@/lib/real-estate/investor-currency"

export default function ExplorerCard({ property: p, selected, compareFull, onCompare, onInfo, currency,displayImage }: {
  property: ExplorerProperty; selected: boolean; compareFull: boolean;
  onCompare: () => void; onInfo: (kind: "ranking" | "verification") => void; currency: InvestorCurrency; displayImage?:string|null;
}) {
  const url = `/real-estate/${encodeURIComponent(p.slug)}`
  const score = coverage(p).score
  const registry = p.registry_only || p.data_quality_limited
  const inventoryCurrency = p.inventory_currency as InvestorCurrency | undefined
  const numericPrice = Number(p.inventory_min_price)
  const knownCurrency = inventoryCurrency && Object.prototype.hasOwnProperty.call(INR_PER_UNIT,inventoryCurrency)
  const converted = !registry && knownCurrency && Number.isFinite(numericPrice) && numericPrice>0
    ? displayCurrency(numericPrice,inventoryCurrency,currency) : null
  if(!isPropertyVisualCard(p))return null // A broken approved source cannot degrade into a misleading property-image card.
  return <article className={styles.card}>
    <div className={styles.cardMedia}><Link href={url} aria-label={`Open ${p.title}`}><PropertyImage slug={p.slug} src={p.image} displayImage={displayImage} published={projectPhoto(p.publishedMedia||[])} alt={p.title} district={p.district} locality={p.location || p.city} propertyType={p.property_type} reraId={p.rera_id} className={styles.approvedImage} /></Link><span className={styles.cardStatus}>{Number(p.active_inventory_count) > 0 ? "Reviewed inventory" : registry ? "Registry record" : "Property record"}</span><SavePropertyButton slug={p.slug} title={p.title} className={styles.save} /></div>
    <div className={styles.cardBody}><div className={styles.cardMeta}><span>{known(p.property_type) || "Project record"}</span><button onClick={() => onInfo("verification")}><ShieldCheck size={12} />{p.verified ? "GTH Verified" : "Review pending"}</button></div>
      <h3 className={styles.cardTitle}><Link href={url}>{p.title}</Link></h3>
      <p className={styles.location}><MapPin size={13} />{[known(p.location) || known(p.city) || p.district, known(p.country)].filter(Boolean).join(" · ") || "Location not recorded"}</p>
      <p className="mt-2 text-xs text-[var(--text-soft)]">{p.rera_id ? (p.official_source_url ? "Registry reference · official source linked" : "Registry reference recorded · verify at source") : "Registration evidence not recorded"}{p.last_verified_at && p.verified ? " · GTH review dated" : ""}</p>
      <dl className={styles.recordFacts}><div><dt>Registration</dt><dd>{p.rera_id || "Not recorded"}</dd></div><div><dt>Recorded entity</dt><dd>{p.developer || p.builder_name || "Not recorded"}</dd></div></dl>
      {p.possession_status && <p className="text-sm capitalize">{p.possession_status.replaceAll("_"," ")}</p>}
      <div className={styles.cardNumbers}><strong>{converted || (registry ? "Price on request" : p.formatted_price || "Price on request")}</strong><div><span><BedDouble size={14} />{p.beds || "—"}<small>beds</small></span><span><Maximize size={14} />{p.sqft ? p.sqft.toLocaleString("en-IN") : "—"}<small>sq ft</small></span></div></div>
      <button className={styles.rank} onClick={() => onInfo("ranking")}><Sparkles size={14} /><span>Record coverage</span><strong>{score}<small>/100</small></strong><ArrowUpRight size={13} /></button>
      <div className={styles.cardBottom}><label title="Compare up to three properties"><input type="checkbox" aria-label={`Compare ${p.title}`} checked={selected} disabled={!selected && compareFull} onChange={onCompare} /><span>{selected ? <><Check size={13} />Selected</> : "Compare"}</span></label><Link href={url}>View details<ArrowUpRight size={14} /></Link></div>
      {converted && inventoryCurrency!==currency && <p className="text-xs text-[var(--text-soft)]">Illustrative static FX conversion from {inventoryCurrency}; not a live rate or offer.</p>}
      {p.is_featured_gold === true && p.verified === true && <span className="gth-badge-gold text-xs">GTH Verified Gold · Independently reviewed</span>}
      {!p.is_featured_gold && <div className="mt-2 text-xs">
        <Link className="font-semibold text-[var(--gold)] underline underline-offset-2"
          href={p.rera_id&&/^P(?:[0-9]{11}|[RMCP][0-9]{13})$/.test(p.rera_id)?"/real-estate/claim-project?rera="+encodeURIComponent(p.rera_id):"/real-estate/post-property"}>
          {p.rera_id && !p.verified ? "Manage this project? Claim & verify" : "Apply for Gold placement · ₹999/mo | $29/mo"}
        </Link>
        <p className="mt-1 text-[var(--text-soft)]">Pricing proposal, not checkout. Claim or submit your project for independent review first.</p>
      </div>}
      <InfraPulsePanel propertyId={Number(p.id)} pulse={p.infraPulse} currency={currency} compact/>
      <ViralCardGenerator kind="property" title={p.title} subtitle={[p.city,p.country].filter(Boolean).join(" · ")} price={converted||undefined} path={url}/>
      <HidePropertyButton slug={p.slug} title={p.title} />
      {(!(registry || p.rera_id) || Number(p.active_inventory_count) > 0) && <PropertyLeadActions inventoryKnown property={{ id: Number(p.id), title: p.title, slug: p.slug, rera_id: p.rera_id }} compact />}
    </div>
  </article>
}
