import {registryDatabase,recordsBySlug} from "@/lib/real-estate/registry-d1"
import {isRegistrySource} from "@/lib/real-estate/registry-source"
import { officialReraHref } from "@/lib/router/deepLinkFactory";
import {readInfraPulse} from "@/lib/intelligence/infraPulse"
import { realEstateListingSchema } from "@/lib/real-estate/listing-schema"
import { cache } from "react"
import { notFound,redirect } from "next/navigation"
import { isIndexableProperty, propertySeo, validPropertySlug } from "@/lib/real-estate/property-seo"
import type { Metadata } from "next"
import { approvedMedia } from "@/lib/real-estate/approved-media"
import { getPublishedProjectMedia, projectCover, publishedMediaUrl } from "@/lib/property-media/published-media"
import {readPublicProjectForPage} from "@/lib/real-estate/public-property-page"
import { supabase } from "@/lib/supabase"
import {RecordPropertyView} from "@/components/real-estate/RecentlyViewed"
import PropertyDetailClient from "@/components/real-estate/PropertyDetailClient"
import { compactDetailData, detailText, projectSearchMeta } from "@/lib/seo/detail-route-seo"
import { isPublicLaunch, siteUrl } from "@/lib/seo/site"

const readProperty = cache(async (slug: string) => {
    if (!validPropertySlug(slug)) return null
    const research = "/real-estate/registry/" + encodeURIComponent(slug)
    // Resolve migrated bookmarks before touching the marketplace database.
    // Never catch Next's redirect signal or cache a failed lookup as a 404.
    let registryUnavailable = false
    let migrated = false
    try {
        const db = registryDatabase()
        migrated = !!db && (await recordsBySlug(db,[slug])).some(row => row.slug === slug)
    } catch {
        registryUnavailable = true
    }
    if (migrated) redirect(research)
    const property = await readPublicProjectForPage(slug)
    if (!property) {
        if (registryUnavailable) throw new Error("Public project record temporarily unavailable")
        return null
    }
    if (isRegistrySource(property)) redirect(research)
    const [units, publishedMedia] = await Promise.all([
        supabase.from("property_inventory").select("id,project_id,listing_type,property_type,bedrooms,bathrooms,area_sqft,price_amount,currency,description,submitter_role,verified,published_at,media_urls,possession_status,area_basis")
            .eq("project_id",property.id).eq("status","published").order("published_at",{ascending:false}).limit(50).abortSignal(AbortSignal.timeout(5000)),
        getPublishedProjectMedia([Number(property.id)]),
    ])
    const inventory = units.error ? [] : units.data || []
    return {...property,active_inventory_count:inventory.length,registry_only:inventory.length===0 && Boolean(property.rera_id),inventory,publishedMedia}
})
type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params
    const property = await readProperty(slug)
    if (!property) notFound()
    const { title, description } = detailText(property.title) ? projectSearchMeta(property,isIndexableProperty(property)) : propertySeo(property)
    const media = approvedMedia(slug, property?.image)
    const published = property ? projectCover(property.publishedMedia) : undefined
    const image = published ? siteUrl(publishedMediaUrl(published.id)) : media?.url || "/images/gth-logo.png"
    const canonical = siteUrl(`/real-estate/${encodeURIComponent(slug)}`)
    const metadata = {
        title: { absolute: title }, description,
        alternates: { canonical },
        robots: { index: (isIndexableProperty(property) || Boolean(property.inventory.length && property.publishedMedia.some((item:{media_type:string})=>item.media_type==="photo"))) && isPublicLaunch(), follow:true },
        openGraph: { title, description, url: canonical, siteName: "GTH PRO", type: "website", images: [{ url: image, alt: published ? `${property?.title} — ${published.media_type === "render" ? "approved architectural render" : "reviewed project image"}` : media ? property?.title : "GTH PRO logo; project photograph not available" }] },
        twitter: { card: "summary_large_image", title, description, images: [image] },
    } satisfies Metadata
    return {...metadata,robots:{...metadata.robots,...(metadata.robots.index?{"max-image-preview":"large" as const,"max-snippet":-1}:{})}}
}

export default async function PropertyPage({ params }: PageProps) {
    const { slug } = await params
    const property = await readProperty(slug)
    if (!property) notFound()
    const infraPulse=(await readInfraPulse([Number(property.id)]))[Number(property.id)]
    const { inventory, publishedMedia } = property
    let related: any[] = []
    if (property.city && property.city !== "City not provided") {
        try {
            const result = await supabase.rpc("search_hybrid_properties", {filters:{city:property.city,mode:"buy",page:1}}).abortSignal(AbortSignal.timeout(5000))
            if (!result.error && Array.isArray(result.data?.items)) related = result.data.items.filter((item:{slug:string})=>item.slug!==slug).slice(0,6)
        } catch { /* Related discovery is optional and cannot block a project page. */ }
    }
    const canonical = siteUrl(`/real-estate/${encodeURIComponent(slug)}`)
    const cover = projectCover(publishedMedia)
    const listing = realEstateListingSchema(property, inventory, publishedMedia, canonical)
    const projectDescription=detailText(property.description,600)
    const indexedRegistry=isIndexableProperty(property)
    const sourceUpdated=typeof property.updated_at==="string"&&Number.isFinite(Date.parse(property.updated_at))
        ?property.updated_at:null
    const structuredData = property ? {
        "@context": "https://schema.org",
        "@graph": [
            ...(listing ? [listing] : []),
            {
                "@type": "WebPage",
                "@id": `${canonical}#page`,
                url: canonical,
                name: property.title,
                ...(cover ? { primaryImageOfPage: { "@type": "ImageObject", url: siteUrl(publishedMediaUrl(cover.id)), caption: `${property.title} — ${cover.media_type === "render" ? "architectural render" : "reviewed project photo"}` } } : {}),
                ...(projectDescription ? { description: projectDescription } : {}),
                ...(sourceUpdated ? { dateModified: sourceUpdated } : {}),
                ...(indexedRegistry ? { about: {
                    "@type": "Place", name: property.title, identifier: property.rera_id,
                    description: "Recorded MahaRERA project registration; current status must be verified with the authority",
                    ...(property.city && property.city !== "City not provided"
                        ? { address: { "@type": "PostalAddress", addressLocality: property.city,
                            ...(property.state && property.state !== "State not provided" ? { addressRegion: property.state } : {}) } } : {}),
                } } : {}),
                breadcrumb: { "@id": `${canonical}#breadcrumb` },
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${canonical}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "GTH PRO Real Estate", item: siteUrl("/real-estate") },
                    ...(indexedRegistry ? [{ "@type": "ListItem", position: 2, name: "MahaRERA Project Registry", item: siteUrl("/real-estate/registry") }] : []),
                    { "@type": "ListItem", position: indexedRegistry ? 3 : 2, name: property.title, item: canonical },
                ],
            },
        ],
    } : null
    return <>
        {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(compactDetailData(structuredData)).replace(/</g, "\\u003c") }} />}
        <RecordPropertyView slug={slug} title={property.title} city={property.city||""}/>
        <PropertyDetailClient slug={slug} initialData={{...property,infraPulse}} related={related} inventory={inventory} publishedMedia={publishedMedia} />
        {indexedRegistry && <aside aria-label="MahaRERA registry record provenance"
            className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
            <div className="gth-glass rounded-2xl p-5">
                <h2 className="text-lg font-semibold">MahaRERA source and current status</h2>
                <p className="mt-2 text-sm leading-7 text-[var(--text-soft)]">
                    This project has a recorded MahaRERA registration reference <strong>{property.rera_id}</strong>.
                    {property.developer && <> Recorded developer: {property.developer}.</>}
                    {property.district && <> District: {property.district}.</>}
                    {property.ingestion_source && <> Dataset source: {property.ingestion_source}.</>}
                    <span data-nosnippet>Imported historical records are not a live registration-status feed.
                    Confirm current status, registration changes and possession directly with MahaRERA.
                    No price, carpet area, completion or sale availability is inferred from missing source fields.</span>
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                    <a href={officialReraHref(property.official_source_url) || "https://maharera.maharashtra.gov.in/projects-search-result"}
                        target="_blank" rel="noopener noreferrer" className="gth-btn inline-flex min-h-11 items-center px-4 text-sm">
                        Verify on MahaRERA (use registration reference above)
                    </a>
                    <a href="/real-estate/registry" className="gth-btn inline-flex min-h-11 items-center px-4 text-sm">
                        Browse MahaRERA project registry
                    </a>
                </div>
                <p className="mt-3 text-xs leading-6 text-[var(--text-soft)]">
                    <span data-nosnippet>Use the registration reference above on the official portal.
                    The official search link is not a verified direct project-detail link.</span>
                </p>
            </div>
            {property.historicalRegistry && <section aria-labelledby="historical-project-record-heading"
                className="gth-glass mt-5 rounded-2xl p-5">
                <h3 id="historical-project-record-heading" className="text-lg font-semibold">
                    Recorded historical project facts
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--text-soft)]">
                    These fields come from a historic operator-supplied MahaRERA CSV snapshot, not a
                    verified live project-detail record. They do not establish current construction,
                    approval, completion or availability.
                </p>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {([
                        ["Project type recorded", property.historicalRegistry.projectType],
                        ["Postal code recorded", property.historicalRegistry.postalCode],
                        ["Proposed completion date in snapshot", property.historicalRegistry.proposedCompletion],
                        ["Status recorded at snapshot time", property.historicalRegistry.recordedStatus],
                        ["Source last modified (historic)", property.historicalRegistry.sourceModified],
                    ] as const).filter(([,value])=>Boolean(value)).map(([label,value])=>(
                        <div key={label} className="min-w-0 border-b border-[var(--border)] pb-2">
                            <dt className="text-[var(--text-soft)]">{label}</dt>
                            <dd className="mt-1 break-words font-medium">{value}</dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-3 text-xs leading-6 text-[var(--text-soft)]">
                    The project registration reference and historical facts above are for research only.
                    Verify the latest registration record and dates on the official MahaRERA website.
                </p>
            </section>}
        </aside>}
    </>
}
