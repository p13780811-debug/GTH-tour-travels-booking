import Link from "next/link";
import HomepageRailArrows from "@/components/home/HomepageRailArrows";
import PhotoCredits from "@/components/media/PhotoCredits";
import {marketplaceRows,type Placement} from "./catalog";
import PublicShelf,{UniqueRail} from "./PublicShelf";
import styles from "./marketplace.module.css";

export default function VisualMarketplace({page,reservedPhotos}:{page:Placement;reservedPhotos?:readonly string[]}){
  const rows=marketplaceRows(page,reservedPhotos);
  if(!rows.length)return null;
  return <PublicShelf page={page}>
    <aside className={styles.market} aria-label="Explore GTH PRO" data-visual-marketplace={page}>
      {rows.map(({id,title,cards})=>{
        const rail="market-"+page+"-"+id;
        return <section key={id} aria-labelledby={rail+"-title"}>
          <header className={styles.heading}>
            <h2 id={rail+"-title"}>{title}</h2>
            <HomepageRailArrows railId={rail} label={title}/>
          </header>
          <ul id={rail} className={styles.rail} tabIndex={0} aria-label={title}>
            <UniqueRail urls={cards.map(c=>c.photo.url)}>{cards.map(({href,title,detail,photo})=><li key={href}>
              <Link href={href} prefetch={false} className={styles.tile}>
                {/* Local reviewed originals, with attribution below the rails. */}
                <img alt="" src={photo.url} width={640} height={480} loading="lazy" decoding="async"/>
                <span className={"gth-glass "+styles.caption}>
                  <strong>{title}</strong><span aria-hidden="true">↗</span>
                  <small>{detail}</small>
                </span>
              </Link>
            </li>)}</UniqueRail>
          </ul>
        </section>;
      })}
      <PhotoCredits photos={rows.flatMap(row=>row.cards.map(card=>card.photo.credit))}/>
    </aside>
  </PublicShelf>;
}
