import { SITE_CONFIG } from "@/lib/site-config";
import { GTH_BRAND_DESCRIPTION } from "@/lib/seo/brand-copy";
import { GTH_SAME_AS_URLS } from "@/lib/social-links";
import { safeStructuredData, siteUrl } from "@/lib/seo/site";

/**
 * One Organization + WebSite graph in the existing root layout.
 * Service URLs are first-party; sameAs contains the owner-confirmed official profiles.
 * Every described service has a public route on
 * the deployed main branch. Discovery/referral is NOT supplier fulfilment.
 * Do not add credentials, analytics, speculative certifications or unmerged PRs.
 */
export default function SiteIdentitySchema() {
  const origin = siteUrl("/");
  const organizationId = origin + "#organization";
  const services = [
    {
      name: "GTH Global Booking Engine and GTH Worldwide Stays",
      type: "Travel planning, comparison and partner booking",
      description: "Compare flights and stays, find tours and activities, and plan trips by rail, bus, ferry, cruise or airport transfer. Booking partners confirm prices and availability.",
      path: "/travel",
    },
    {
      name: "Global Real Estate Research, Buyer Intelligence and B2B Leads",
      type: "Global property registry references, market intelligence, buyer financial planning, ownership workflows and property enquiries",
      description: "Explore property records, compare markets and localities, and use mortgage, affordability and rental planning tools. Registry records are separate from verified sale listings.",
      path: "/real-estate",
    },
    {
      name: "Public Tender Intelligence, Eligibility and Bid Preparation",
      type: "Source-attributed multi-country procurement research, eligibility checks, deadline management and bid-readiness workspace",
      description: "Find public tenders by country and sector, review source documents and deadlines, and prepare bid checklists. The issuing authority confirms current eligibility and requirements.",
      path: "/tender",
    },
    {
      name: "GTH Event Concierge: worldwide tickets and stadium guides",
      type: "GTH Event Concierge for independent ticket-source research and venue planning",
      description: "Research sports, concerts, theatre, attractions and stadium guides with independent ticket-source links. Ticket supply, admission and checkout are not guaranteed by GTH PRO.",
      path: "/tickets",
    },
  ] as const;
  const publicPages = [
    { name: "Travel platform", path: "/travel" },
    { name: "Flight search", path: "/flights" },
    { name: "Hotel search and booking", path: "/hotels" },
    { name: "Tours and activities", path: "/tours" },
    { name: "Worldwide activities", path: "/activities" },
    { name: "Source-attributed attractions", path: "/attractions" },
    { name: "Partner-managed travel deals", path: "/travel/deals" },
    { name: "Cruises and sightseeing sailings", path: "/cruises" },
    { name: "Rail travel search", path: "/train" },
    { name: "Bus travel search", path: "/bus" },
    { name: "Airport and ground transfers", path: "/transfers" },
    { name: "Worldwide destinations", path: "/destinations" },
    { name: "Real estate discovery", path: "/real-estate" },
    { name: "Public project registry", path: "/real-estate/registry" },
    { name: "Property buyer planning tools", path: "/real-estate/tools" },
    { name: "Source-backed property market intelligence", path: "/real-estate/market-intelligence" },
    { name: "Property submissions for review", path: "/real-estate/post-property" },
    { name: "Public tender discovery", path: "/tender" },
    { name: "Tender preparation services", path: "/tender/services" },
    { name: "Tender eligibility and application assistant", path: "/tender/assistant" },
    { name: "Worldwide ticket-source finder", path: "/tickets" },
    { name: "Stadium and venue guides", path: "/stadiums" },
    { name: "About GTH PRO", path: "/about" },
    { name: "Verification and Transparency", path: "/verification" },
    { name: "How GTH PRO Works", path: "/system" },
    { name: "GTH PRO Ecosystem Manifest", path: "/gth-ecosystem-manifest" },
    { name: "Contact and B2B enquiries", path: "/contact" },
    { name: "Affiliate Disclosure", path: "/affiliate-disclosure" },
  ] as const;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "GTH PRO Global",
        alternateName: ["GTH PRO", "Global Technical Hub"],
        url: origin,
        description: GTH_BRAND_DESCRIPTION,
        logo: siteUrl("/images/gth-logo.png"),
        email: SITE_CONFIG.contactEmail,
        sameAs: GTH_SAME_AS_URLS,
        knowsAbout: [
          "Flight and hotel comparison, destination guides and trip planning",
          "Cruises, tours, activities, trains, buses, ferries and airport transfers",
          "Property registry discovery, developer/broker onboarding, comparative market evidence, affordability and mortgage calculations, buyer CRM and direct B2B enquiries",
          "Source-backed public tenders, deadline awareness, eligibility self-assessment, bid preparation, document and pre-bid planning",
          "GTH Event Concierge: worldwide sports, concert, theatre and stadium ticket-source research",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "GTH PRO public digital discovery and research services",
          itemListElement: services.map(service => ({
            "@type": "Service",
            name: service.name,
            serviceType: service.type,
            description: service.description,
            url: siteUrl(service.path),
            provider: { "@id": organizationId },
          })),
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "business enquiries",
          email: SITE_CONFIG.contactEmail,
          url: siteUrl("/contact"),
        },
        subjectOf: [
          {
            "@type": "WebPage",
            name: "GTH PRO Verification and Transparency",
            url: siteUrl("/verification"),
          },
          {
            "@type": "WebPage",
            name: "How GTH PRO Works",
            url: siteUrl("/system"),
          },
          {
            "@type": "WebPage",
            name: "Worldwide ticket and venue-source discovery",
            url: siteUrl("/tickets"),
          },
          {
            "@type": "WebPage",
            name: "GTH PRO Ecosystem Manifest",
            url: siteUrl("/gth-ecosystem-manifest"),
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": origin + "#website",
        name: "GTH PRO Global",
        alternateName: ["GTH PRO", "Global Technical Hub"],
        url: origin,
        description: GTH_BRAND_DESCRIPTION,
        publisher: { "@id": organizationId },
        inLanguage: "en",
        about: services.map(service => ({
          "@type": "Service",
          name: service.name,
          description: service.description,
          url: siteUrl(service.path),
        })),
        hasPart: publicPages.map(page => ({
          "@type": "WebPage",
          name: page.name,
          url: siteUrl(page.path),
        })),
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: safeStructuredData(graph),
  }} />;
}
