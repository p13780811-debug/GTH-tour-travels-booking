"use client";

import {useEffect,useState,type ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowUpRight,Pause,Play} from "lucide-react";
import {campaigns,spotlights,destinations,promos} from "./homepageVisuals";
import styles from "./FlagshipHome.module.css";
import HomepageRailArrows from "./HomepageRailArrows";

function Title({id,children,detail}:{id:string;children:ReactNode;detail?:string}){
  return <header className={styles.marketSectionHeading}><h2 id={id}>{children}</h2>{detail&&<p>{detail}</p>}</header>;
}

export function CampaignRail(){
  const [filter,setFilter]=useState<"all"|"travel"|"business">("all");
  return <section aria-labelledby="home-campaigns" className={styles.marketSection}>
    <Title id="home-campaigns" detail="Explore GTH PRO discovery campaigns. Availability and terms are confirmed on the relevant service pages.">Live GTH PRO Campaigns</Title>
    <div className={styles.campaignFilters} role="group" aria-label="Filter campaigns">
      {(["all","travel","business"] as const).map(value=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{value==="all"?"All":value==="travel"?"Travel":"Business"}</button>)}
    </div>
    <HomepageRailArrows railId="home-campaign-rail" label="campaigns"/>
    <ul id="home-campaign-rail" className={styles.campaignRail}>
      {campaigns.filter(item=>filter==="all"||item[0]===filter).map(([,title,detail,image,href])=><li key={title}><Link href={href} prefetch={false} className={"gth-master-home "+styles.campaignCard}><div className={styles.campaignPhoto}><Image src={image} alt="" fill sizes="(max-width: 767px) 88vw, (max-width: 1023px) 50vw, 33vw" className={styles.marketCover}/></div><span className={styles.editorialBadge}>GTH PRO</span><div className={styles.photoDock+" "+styles.campaignCopy}><div className={styles.photoDockText}><h3>{title}</h3><p>{detail}</p></div><span className={styles.marketLink}>Explore <ArrowUpRight size={16} aria-hidden="true"/></span></div></Link></li>)}
    </ul>
  </section>;
}

export function SpotlightBanner(){
  const [index,setIndex]=useState(0);
  const [paused,setPaused]=useState(false);
  const [hovered,setHovered]=useState(false);
  useEffect(()=>{
    if(paused||hovered)return;
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer=window.setInterval(()=>{if(!preference.matches&&!document.hidden)setIndex(value=>(value+1)%spotlights.length);},4500);
    return ()=>window.clearInterval(timer);
  },[paused,hovered,index]);
  return <section className={styles.marketSection} aria-label="GTH PRO spotlight" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={event=>{if(!event.target.closest("[data-spotlight-toggle]"))setPaused(true);}}>
    <div className={"gth-master-home "+styles.spotlight}>
      {spotlights.map(([title,detail,image,href],i)=><div key={title} className={styles.spotlightSlide} data-active={index===i} aria-hidden={index!==i}>
        <Image src={image} alt="" fill sizes="(max-width: 680px) 100vw, 1200px" className={styles.marketCover}/>
        <span className={styles.editorialBadge}>SPOTLIGHT</span><div className={styles.photoDock+" "+styles.spotlightCopy}><div className={styles.photoDockText}><h2>{title}</h2><p>{detail}</p></div><Link href={href} prefetch={false} tabIndex={index===i?0:-1} className={styles.photoDockAction}>Explore <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
      </div>)}
      <div className={styles.spotlightControls} role="group" aria-label="Spotlight slideshow">
        {spotlights.map(([title],i)=><button type="button" className={styles.spotlightDot} key={title} aria-label={"Show spotlight: "+title} aria-pressed={index===i} onClick={()=>{setIndex(i);setPaused(true);}}><span aria-hidden="true"/></button>)}
        <button type="button" className={styles.spotlightToggle} data-spotlight-toggle aria-label={paused?"Play spotlight":"Pause spotlight"} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={16} aria-hidden="true"/>:<Pause size={16} aria-hidden="true"/>}</button>
      </div>
    </div>
  </section>;
}

export function TrendingBento(){
  return <section className={styles.marketSection} aria-labelledby="home-trending"><Title id="home-trending" detail="Find your next city, from familiar favourites to new horizons.">Trending destinations</Title>
    <ul className={styles.destinationBento}>{destinations.map(([name,country,image,href])=><li key={name}><Link href={href} prefetch={false} className={"gth-master-home "+styles.destinationTile}><Image src={image} alt="" fill sizes="(max-width: 680px) 50vw, 40vw" className={styles.marketCover}/><span className={styles.destinationLabel}><strong>{name}</strong><small>{country}</small></span></Link></li>)}</ul>
  </section>;
}

export function SplitPromos(){
  return <section className={styles.marketSection} aria-label="More from GTH PRO"><div className={styles.splitPromos}>{promos.map(([title,detail,image,href])=><Link key={title} href={href} prefetch={false} className={"gth-master-home "+styles.splitPromo}><Image src={image} alt="" fill sizes="(max-width: 680px) 100vw, 50vw" className={styles.marketCover}/><span className={styles.editorialBadge}>GTH PRO</span><div className={styles.photoDock+" "+styles.splitCopy}><div className={styles.photoDockText}><h2>{title}</h2><p>{detail}</p></div><span className={styles.marketLink}>Explore <ArrowUpRight size={16} aria-hidden="true"/></span></div></Link>)}</div></section>;
}
