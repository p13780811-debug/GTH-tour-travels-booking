import "server-only";
import type { MediaResolverSession } from "@/lib/media/mediaFactory";
import { createMediaResolverSession } from "@/lib/media/mediaFactory";
import { resolveLocationPhoto } from "@/lib/media/locationMedia";
import { campaignActive, orderedCampaigns, promotionDestination, promotionEntry, type Placement } from "@/lib/partners/spotlight";
import PhotoCredits from "@/components/media/PhotoCredits";
import PublicWebVitals from "./PublicWebVitals";
import PromotionControls from "./PromotionControls";
import styles from "./spotlight.module.css";

export default function PartnerSpotlight({ placement, mediaSession = createMediaResolverSession() }: {
  placement: Placement;
  mediaSession?: MediaResolverSession;
}) {
  const now = Date.now();
  const cards = orderedCampaigns(placement).flatMap(campaign => {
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
  const brands = cards.map(({ campaign, active }) =>
    <li key={campaign.id} data-brand={campaign.id} hidden={!active}>{campaign.brand}</li>
  );
  return <section data-partner-spotlight={placement} aria-labelledby={"partners-" + placement} className={styles.section}>
    <PublicWebVitals/>
    <header className={styles.heading}>
      <div><h2 id={"partners-" + placement}>Partner spotlight</h2>
        <p>GTH PRO may earn a commission on eligible bookings. <a href="/affiliate-disclosure">Affiliate disclosure</a></p>
      </div>
      <PromotionControls placement={placement}/>
    </header>
    <div className={styles.strip} data-brand-strip tabIndex={0} role="region" aria-label="Featured brands">
      <div className={styles.track}>
        <ul>{brands}</ul><ul aria-hidden="true" className={styles.copy}>{brands}</ul>
      </div>
    </div>
    <ul id={"offers-" + placement} data-offer-rail className={styles.rail} tabIndex={0} aria-label="Partner offers">
      {cards.map(({ campaign: c, href, photo, active }) =>
        <li key={c.id} hidden={!active} data-promotion={c.id} data-name={c.brand} data-start={c.startsAt} data-end={c.endsAt ?? undefined}
          className={"gth-glass " + styles.card}>
          <div className={styles.creative} data-mobile-ratio={c.mobileRatio} data-desktop-ratio={c.desktopRatio}>
            {photo && <img className={styles.photo} src={photo.url} width={960} height={540}
              alt={photo.alt} loading="lazy" decoding="async"/>}
            <img src={"/partners/marks/" + c.id + ".webp"} width={384} height={128}
              className={photo ? styles.cornerMark : styles.centerMark} alt={c.brand} loading="lazy" decoding="async"/>
          </div>
          <div className={styles.body}>
            <div className={styles.meta}><span>{c.vertical}</span><small>{c.badge}</small></div>
            <h3>{c.headline}</h3>
            <a data-promotion-link href={href} rel="sponsored noopener noreferrer"
              target={c.id === "impact" ? undefined : "_blank"} className={"gth-btn gth-btn-gold " + styles.cta}>
              {c.cta}<span aria-hidden="true">↗</span>
            </a>
          </div>
        </li>)}
    </ul>
    <PhotoCredits photos={cards.map(c => c.photo?.credit)}/>
  </section>;
}
