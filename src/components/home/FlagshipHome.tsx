import FlagshipDiscovery from "./FlagshipDiscovery";
import HomepageRailArrows from "./HomepageRailArrows";
import HomepageHero from "./HomepageHero";
import {CampaignRail,SpotlightBanner,TrendingBento,SplitPromos} from "./HomepageVisualZones";
import {homepageVisualAssets} from "./homepageVisuals";
import {HomepagePhotoRail} from "./HomepageSupplierRails";
import {HOTEL_COUNTRIES} from "@/lib/travel/hotel-audience";
import PartnerSpotlight from "@/components/partners/PartnerSpotlight";
import { SITE_CONFIG } from "@/lib/site-config";
import FlagshipImage from "./FlagshipImage";
import BrandVideo from "@/components/brand/BrandVideo";
import HomeCapabilityProof from "./HomeCapabilityProof";
import ThemeToggle from "@/components/ThemeToggle";
import OfficialSocialLinks from "@/components/sections/OfficialSocialLinks";
import Link from "next/link";
import { ArrowUpRight, Building2, ChartNoAxesCombined, Database, FileSearch, Globe2, Hotel, MapPinned, Plane, Ticket, Search, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";
import styles from "./FlagshipHome.module.css";

const matchDayPlanPath = "/stadiums/wankhede-stadium#match-day-plan";

const pillars = [
  {
    id: "estate",
    title: "Real Estate",
    image: "/images/real-estate.jpg",
    alt: "Luxury property architecture at sunset",
    href: "/real-estate",
    eyebrow: "Buy · Sell · Discover",
    description: "Global property intelligence",
    Icon: Building2,
    links: [
      { label: "Explore Properties", href: "/real-estate", Icon: Building2 },
      { label: "Global Markets", href: "/real-estate", Icon: Globe2 },
      { label: "Property Tools", href: "/real-estate/tools", Icon: ChartNoAxesCombined },
      { label: "List a Property", href: "/real-estate/post-property", Icon: ShieldCheck },
    ],
  },
  {
    id: "travel",
    title: "Travel",
    image: "/images/travel.jpg",
    alt: "Cinematic international travel destination",
    href: "/travel",
    eyebrow: "Flights · Hotels · Tours",
    description: "Discover the world",
    Icon: Plane,
    links: [
      { label: "Flights", href: "/flights", Icon: Plane },
      { label: "Hotels", href: "/hotels", Icon: Hotel },
      { label: "Tours", href: "/tours", Icon: MapPinned },
      { label: "Destinations", href: "/destinations", Icon: Globe2 },
    ],
  },
  {
    id: "tender",
    title: "Tender",
    image: "/images/tender.jpg",
    alt: "Global skyline representing public procurement and infrastructure",
    href: "/tender",
    eyebrow: "Research · Readiness · Sources",
    description: "Source-first opportunities",
    Icon: FileSearch,
    links: [
      { label: "Tender Gateway", href: "/tender", Icon: FileSearch },
      { label: "Find Opportunities", href: "/tender", Icon: Search },
      { label: "Tender Assistant", href: "/tender/assistant", Icon: Sparkles },
      { label: "Business Partners", href: "/partners", Icon: Users },
    ],
  },
  {
    id:"tickets",
    title:"Worldwide Tickets",
    image:"/images/editorial/sports.svg",
    alt:"Original event and stadium ticket editorial illustration",
    href:"/tickets",
    eyebrow:"Sports · Concerts · Events",
    description:"Discover ticket sources and venue guides",
    Icon:Ticket,
    links:[
      {label:"Ticket Finder",href:"/tickets",Icon:Ticket},
      {label:"Stadium Guides",href:"/stadiums",Icon:MapPinned},
      {label:"Ticket Categories",href:"/tickets",Icon:Search},
      {label:"Event Guides",href:"/blog?category=Tickets#journal",Icon:Globe2},
    ],
  },
] as const;

const capabilities = [
  { title: "AI-powered", detail: "Intelligence", Icon: Sparkles },
  { title: "Data-driven", detail: "Discovery", Icon: Database },
  { title: "Connected", detail: "Technology", Icon: Zap },
  { title: "Source-aware", detail: "Workflows", Icon: ShieldCheck },
  { title: "One global", detail: "Ecosystem", Icon: Globe2 },
] as const;

function BrandGlobe() {
  return (
    <svg className={styles.brandGlobe} viewBox="0 0 180 180" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="flagship-logo-gold" x1="0" y1="0" x2=".8" y2="1">
          <stop offset="0" stopColor="#fff4ad" /><stop offset=".45" stopColor="#ffe074" /><stop offset="1" stopColor="#e89c0d" />
        </linearGradient>
        <radialGradient id="flagship-sphere" cx=".32" cy=".24" r=".8">
          <stop offset="0" stopColor="#113b56" /><stop offset="1" stopColor="#000a15" />
        </radialGradient>
        <clipPath id="flagship-clip"><circle cx="76" cy="104" r="57" /></clipPath>
      </defs>
      <path d="M34 58C2 83 4 130 28 155c29 29 79 31 109 4 27-24 36-56 22-86" fill="none" stroke="url(#flagship-logo-gold)" strokeWidth="5.8"/>
      <circle cx="76" cy="104" r="61" fill="url(#flagship-logo-gold)" />
      <circle cx="76" cy="104" r="57" fill="url(#flagship-sphere)" />
      <g clipPath="url(#flagship-clip)" fill="url(#flagship-logo-gold)">
        <path d="m65 47 10 1-3 7-6 3 1 7-6 3-4-6 2-10ZM79 48l6 4 4-1 6 5-4 7-9-2-2 4-6-3 1-6ZM96 51l14 4 10 9 10 12 3 13-10-1-5-7-9-1-3 6-11-2-8 4-9-3-4-6 5-4-3-4 7-5 8 4 4-5-6-6Z" />
        <path d="m67 72 7 2 1 7 7 5 10 1 6 9 7 6-2 9-5 3-2 12-9 11-4 11-7 3-6-13 1-8-8-10-4-8-9-3-2-10 4-12 7-5 6 1Z" />
        <path d="m108 100 10-3 4 6 8 4-1 10-7-1-5-7-7-2Zm-7 31 4-2 2 5-4 12-4-2Z" />
        <path d="m16 68 7-6 11-2 8 5-1 8-8 2-3 7-9 4-5 10-7-2Zm14 28 8 2 5 10 3 8-6 3-4-12-7-3Zm11 24 10 4 8 12-3 10-8 10-8-13-3-13Z" />
      </g>
      <circle cx="76" cy="104" r="57" fill="none" stroke="#fff2a1" strokeWidth="1.2" opacity=".8" />
      <path d="M29 66c24-27 59-30 85-14" fill="none" stroke="#fff6ba" strokeWidth="2.1" />
      <g transform="translate(117 5) rotate(37 22 30)">
        <path fill="url(#flagship-logo-gold)" d="M22 0c-2.1 0-3.4 2.1-3.4 4.6v12L0 28.7v4.5l18.6-6.3v12.3l-6.3 4.7v3.3L22 44l9.7 3.2v-3.3l-6.3-4.7V26.9L44 33.2v-4.5L25.4 16.6v-12C25.4 2.1 24.1 0 22 0Z" />
      </g>
    </svg>
  );
}

export default function FlagshipHome() {
  return (
    <main className={styles.site} id="main-content">
      <ThemeToggle syncOnly />
      <a className={styles.skipLink} href="#pillars">Skip to platforms</a>
      <HomepageHero countries={HOTEL_COUNTRIES} header={(
        <header className={styles.topbar}>
          <Link href="/" aria-label="GTH PRO homepage" className={styles.headerBrand}>
            <span className={styles.headerVideo}>
              <BrandVideo name="logo-motion" label="GTH PRO animated official logo" className={styles.headerVideoMedia} controls={false} loop={true} />
            </span>
            <span className={styles.headerBrandLabel}>
              <span className={styles.headerBrandName}>GTH <strong>PRO</strong></span>
              <span className={styles.headerBrandSubtitle}>GLOBAL TECHNICAL HUB</span>
            </span>
          </Link>
          <nav className={styles.topNav} aria-label="GTH PRO platforms">
            <Link href="/mega-aggregator" className={styles.ecosystemLink}>Global Gateway <ArrowUpRight size={15}/></Link>
            <Link href="/intelligence">Decision Desk</Link>
            <Link href="/real-estate">Real Estate</Link>
            <Link href="/travel">Travel</Link>
            <Link href="/tender">Tender</Link>
            <Link href="/tickets">Tickets</Link>
          </nav>
        </header>
      )} brand={(
          <h1 className={styles.brand} id="flagship-heading" aria-label="GTH PRO">
            <span className={styles.brandSilver}>GTH</span>
            <span className={styles.brandPro}><span className={styles.brandGold}>PRO</span><BrandGlobe /></span>
          </h1>
      )}/>
      <CampaignRail />
      <div className={styles.marketSection}><HomepagePhotoRail kind="hotel"/></div>
      <SpotlightBanner />
      <div className={styles.marketSection}><HomepagePhotoRail kind="activity"/></div>
      <TrendingBento />
      <SplitPromos />
      <FlagshipDiscovery reserved={[...homepageVisualAssets,...pillars.map(pillar=>pillar.image)]} />
      <div className="gth-master-home">
      <section className={styles.intelligenceSection} aria-labelledby="home-intelligence">
        <div className={styles.intelligenceIntro}>
          <p className={styles.campaignBrand}>GTH PRO GLOBAL</p>
          <h2 id="home-intelligence">Global Intelligence Ecosystem</h2>
          <p>One place to explore travel, property, public procurement and worldwide events.</p>
          <section aria-label="GTH PRO app and Research Desk shortcuts" className={styles.intelligenceActions}>
            <Link href="/app" prefetch={false} className={`gth-btn-gold ${styles.marketGold}`}>Open GTH PRO App Home <ArrowUpRight size={17} aria-hidden="true"/></Link>
            <Link href="/app/board" prefetch={false} className={styles.intelligenceSecondary}>My Research Desk <ArrowUpRight size={17} aria-hidden="true"/></Link>
          </section>
          <details className="w-full max-w-3xl min-w-0">
            <summary className="cursor-pointer py-2 text-sm font-semibold">Search all GTH PRO services</summary>
          <form action="/search" method="get" role="search" aria-label="GTH PRO Master Search" className={styles.masterSearch}>
            <div className={styles.masterSearchField}>
              <Search size={21} strokeWidth={1.8} aria-hidden="true" />
              <label htmlFor="gth-master-query" className="sr-only">Search across the GTH PRO ecosystem</label>
              <input id="gth-master-query" type="search" name="q" required maxLength={100}
                autoComplete="off" placeholder="Search hotels, property, tenders, tickets..." />
            </div>
            <label htmlFor="gth-master-category" className="sr-only">Choose a GTH PRO platform</label>
            <select id="gth-master-category" name="category" defaultValue="all">
              <option value="all">All GTH PRO</option>
              <option value="property">Real Estate</option>
              <option value="hotel">Hotels</option>
              <option value="flight">Flights</option>
              <option value="tour">Tours</option>
              <option value="destination">Destinations</option>
              <option value="tender">Tenders</option>
              <option value="ticket">Worldwide Tickets</option>
              <option value="blog">Travel Guides</option>
            </select>
            <button type="submit" className={`gth-btn-gold ${styles.masterSearchSubmit}`}>
              <span>Search</span><ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </form>
          </details>
          <nav aria-label="Find a verified next step" className="relative z-[5] mt-1 flex max-w-full flex-wrap justify-center gap-2">
            <Link href="/intelligence" prefetch={false} aria-label="Ask GTH AI in the source-backed Decision Desk"
              className="gth-btn-gold inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold sm:px-4 sm:text-sm">
              <Sparkles size={15} aria-hidden="true" /> Ask GTH AI
            </Link>
            <Link href={matchDayPlanPath} prefetch={false} aria-label="Plan Wankhede match day"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--flag-edge)] bg-[var(--flag-navy)] px-2.5 py-2 text-xs font-bold text-[var(--flag-gold)] sm:px-4 sm:text-sm">
              <Ticket size={15} aria-hidden="true" /> Plan match day
            </Link>
          </nav>
        </div>
      <HomepageRailArrows railId="pillars" label="platforms"/>
      <section className={styles.pillars} id="pillars" aria-label="Explore Real Estate, Travel, Tender and Worldwide Tickets platforms">
        {pillars.map(({id,title,image,alt,href,eyebrow,description,Icon,links})=>(
          <article key={id} className={styles.pillar}>
            <FlagshipImage src={image} alt={alt} priority={id==="travel"} className={styles.pillarImage} />
            <div className={styles.pillarShade} aria-hidden="true"/>
            <div className={styles.pillarTitle}>
              <Icon className={styles.pillarIcon} strokeWidth={1.4}/>
              <div><h2>{title}</h2><p>{eyebrow}<span>{description}</span></p></div>
            </div>
            <Link href={href} className={styles.panelEntry} aria-label={`Explore ${title}`}><span>Explore {title}</span><ArrowUpRight size={20}/></Link>
            <nav className={styles.featureTray} aria-label={`${title} features`}>
              {links.map(({label,href:featureHref,Icon:FeatureIcon})=>(
                <Link key={label} href={featureHref} className={styles.feature}>
                  <FeatureIcon strokeWidth={1.7} aria-hidden="true"/><span>{label}</span>
                </Link>
              ))}
            </nav>
          </article>
        ))}
      </section>
        <HomeCapabilityProof />
      <section className={styles.capabilities} aria-label="GTH PRO technology values">
        {capabilities.map(({title,detail,Icon})=>(
          <div className={styles.capability} key={title}>
            <Icon aria-hidden="true" strokeWidth={1.5}/><p>{title}<span>{detail}</span></p>
          </div>
        ))}
      </section>
      </section>
      </div>
      <PartnerSpotlight placement="home" />
      <footer className={styles.cityFooter}>
        <div className={styles.cityOverlay}/>
        <div data-nosnippet="" className={styles.footerContent}>
          <p className={styles.footerEyebrow}>One global vision. Four connected platforms.</p>
          <Link href="/mega-aggregator" className={styles.portalLink}><Globe2 aria-hidden="true" size={28}/><span>Enter the GTH PRO Ecosystem</span><ArrowUpRight aria-hidden="true" size={25}/></Link>
          <p className={styles.footerCategory}>Real Estate <span>·</span> Travel <span>·</span> Tenders <span>·</span> Tickets</p>
          <div className="w-full pt-4 sm:pt-8">
            <div className="flex justify-center"><OfficialSocialLinks /></div>
            <div className={`${styles.footerSmall} mt-2!`}><span>© {new Date().getFullYear()} GTH PRO · Global Technical Hub</span><span className="inline-flex flex-wrap justify-center gap-x-4 gap-y-2"><Link href="/about">About</Link><Link href="/verification">Verification</Link><Link href="/affiliate-disclosure">Affiliate Disclosure</Link><Link href="/contact">Contact & Partnerships</Link><a href={`mailto:${SITE_CONFIG.supportEmail}`}>{SITE_CONFIG.supportEmail}</a></span></div>
          </div>
        </div>
      </footer>
    </main>
  );
}
