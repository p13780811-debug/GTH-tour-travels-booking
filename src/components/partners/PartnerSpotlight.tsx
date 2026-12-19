import "server-only";
import { flightPartnerPrograms } from "@/lib/flights/partners";
import type { MediaResolverSession } from "@/lib/media/mediaFactory";
import { createMediaResolverSession } from "@/lib/media/mediaFactory";
import {resolveBanners} from "@/lib/partners/resolve-banners";
import ContextualPromoBannerStrip from "./ContextualPromoBannerStrip";
import { campaignActive, customerCampaigns, promotionDestination, type Placement } from "@/lib/partners/spotlight";
import PublicWebVitals from "./PublicWebVitals";
import styles from "./spotlight.module.css";

export default function PartnerSpotlight({ placement, mediaSession = createMediaResolverSession() }: {
  placement: Placement;
  mediaSession?: MediaResolverSession;
}) {
  const now = Date.now();
  const customerOffers = customerCampaigns(placement);
  // The flagship homepage is a brand directory, not a referral advertising feed.
  // No external links, campaign cards, provider badges or animated brand marquee.
  if (placement === "home") {
    const partners = customerOffers.filter(c => campaignActive(c, now) && promotionDestination(c.id, placement));
    const featuredNames = new Set(partners.map(c => c.brand.toLowerCase()));
    const additionalNames = [...new Set(flightPartnerPrograms
      .filter(p => Boolean(p.destination) && !featuredNames.has(p.name.toLowerCase()))
      .map(p => p.name))];
    if (!partners.length && !additionalNames.length) return null;
    return <section aria-labelledby="home-partners" className={styles.section}>
      <PublicWebVitals/>
      <h2 id="home-partners" className="text-center font-semibold text-2xl">Our Partners</h2>
      <p className="mt-2 text-center text-sm text-[var(--text-soft)]">Travel booking and discovery providers</p>
      <ul className={styles.partnerGrid}>
        {partners.map(c => <li key={c.id} className={styles.partnerItem}>
          <img src={"/partners/marks/" + c.id + ".webp"} width={384} height={128} alt="" loading="lazy" decoding="async"/>
          <span>{c.brand}</span>
        </li>)}
      </ul>
      {additionalNames.length > 0 && <ul aria-label="Additional travel referral and widget providers" className="mx-auto mt-4 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 text-center text-sm text-[var(--text)]">
        {additionalNames.map(name => <li key={name}>{name}</li>)}
      </ul>}
    </section>;
  }
  const cards = resolveBanners(placement,mediaSession,now);
  return <ContextualPromoBannerStrip placement={placement} cards={cards}/>;
}
