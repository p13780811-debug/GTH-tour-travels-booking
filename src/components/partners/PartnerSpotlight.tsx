import "server-only";
import { flightPartnerPrograms } from "@/lib/flights/partners";
import type { MediaResolverSession } from "@/lib/media/mediaFactory";
import { createMediaResolverSession } from "@/lib/media/mediaFactory";
import { resolveLocationPhoto } from "@/lib/media/locationMedia";
import { campaignActive, customerCampaigns, promotionDestination, promotionEntry, type Placement } from "@/lib/partners/spotlight";
import PhotoCredits from "@/components/media/PhotoCredits";
import PublicWebVitals from "./PublicWebVitals";
import PromotionControls from "./PromotionControls";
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
  const cards = customerOffers.flatMap(campaign => {
    const href = campaign.id === "12go" || campaign.id === "nuitee" || campaign.endsAt
      ? promotionEntry(campaign.id, placement)
      : promotionDestination(campaign.id, placement);
    if (!href) return [];
    const photo = campaign.photo && resolveLocationPhoto(mediaSession, "spotlight:" + campaign.id, {
      city: campaign.photo[0], country: campaign.photo[1],
    });
    return [{ campaign, href, photo, active: campaignActive(campaign, now) }];
  });
  if (!cards.length) return null;
  return <section data-partner-spotlight={placement} aria-labelledby={"partners-" + placement} className={styles.section}>
    <PublicWebVitals/>
    <header className={styles.heading}>
      <div><h2 id={"partners-" + placement}>Travel offers</h2>
        <p><span data-nosnippet="">GTH PRO may earn a commission on eligible bookings. <a href="/affiliate-disclosure">Affiliate disclosure</a></span></p>
      </div>
      <PromotionControls placement={placement}/>
    </header>
    <ul id={"offers-" + placement} data-offer-rail className={styles.rail} tabIndex={0} aria-label="Travel offers">
      {cards.map(({ campaign: c, href, photo, active }) =>
        <li key={c.id} hidden={!active} data-promotion={c.id} data-name={c.brand} data-start={c.startsAt} data-end={c.endsAt ?? undefined}
          className={"gth-glass " + styles.card}>
          <div className={styles.creative} data-mobile-ratio={c.mobileRatio} data-desktop-ratio={c.desktopRatio}>
            {photo && <img className={styles.photo} src={photo.url} width={960} height={540}
              alt={photo.alt} loading="lazy" decoding="async"/>}
          </div>
          <div className={styles.body}>
            <div className={styles.meta}><span>{c.vertical}</span></div>
            <h3>{c.headline}</h3>
            <a data-promotion-link href={href} rel="sponsored noopener noreferrer"
              target="_blank" className={"gth-btn gth-btn-gold " + styles.cta}>
              {c.cta}<span aria-hidden="true">↗</span>
            </a>
          </div>
        </li>)}
    </ul>
    <PhotoCredits photos={cards.map(c => c.photo?.credit)}/>
  </section>;
}
