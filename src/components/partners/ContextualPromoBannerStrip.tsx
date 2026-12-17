import type {Placement} from "@/lib/partners/spotlight";
import type {ResolvedBanner} from "@/lib/partners/resolve-banners";
import PromotionControls from "./PromotionControls";
import PhotoCredits from "@/components/media/PhotoCredits";
import PublicWebVitals from "./PublicWebVitals";
import styles from "./spotlight.module.css";

export default function ContextualPromoBannerStrip({placement,cards}:{placement:Placement;cards:ResolvedBanner[]}){
  if (!cards.length) return null;
  return <section data-partner-spotlight={placement} data-nosnippet="" aria-labelledby={"partners-" + placement} className={styles.section}>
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
          className={styles.card}>
          <div className={styles.creative} data-mobile-ratio={c.mobileRatio} data-desktop-ratio={c.desktopRatio}>
            {photo && <img className={styles.photo} src={photo.url} width={960} height={540}
              alt={photo.alt} loading="lazy" decoding="async"/>}
          </div>
          <div className={"gth-glass "+styles.body}>
            <div className={styles.meta}><span>GTH PRO</span><span>{c.vertical}</span></div>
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
