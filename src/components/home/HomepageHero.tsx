"use client";

import {useEffect,useState,type ReactNode} from "react";
import Image from "next/image";
import HomepageSearchConsole from "./HomepageSearchConsole";
import {heroSlides,type HomepageMode} from "./homepageVisuals";
import styles from "./FlagshipHome.module.css";

export default function HomepageHero({header,brand,countries}:{header:ReactNode;brand:ReactNode;countries:readonly {code:string;name:string}[]}) {
  const [mode,setMode]=useState<HomepageMode>("stays");
  const [paused,setPaused]=useState(false);
  const [hovered,setHovered]=useState(false);
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>setReduced(preference.matches);
    sync();
    preference.addEventListener("change",sync);
    return ()=>preference.removeEventListener("change",sync);
  },[]);
  useEffect(()=>{
    if(paused||hovered||reduced)return;
    const timer=window.setInterval(()=>{
      if(!document.hidden)setMode(current=>heroSlides[(heroSlides.findIndex(item=>item[0]===current)+1)%heroSlides.length][0]);
    },4500);
    return ()=>window.clearInterval(timer);
  },[paused,hovered,reduced,mode]);
  const current=heroSlides.find(item=>item[0]===mode)??heroSlides[0];
  const select=(next:HomepageMode)=>{setPaused(true);setMode(next);};
  return <>
    <section className={styles.marketHero} aria-labelledby="flagship-heading" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocusCapture={()=>setPaused(true)}>
      <div className={styles.marketHeroPhotos} aria-hidden="true">
        {heroSlides.map(([id,,,,image])=><div key={id} className={styles.marketHeroPhoto} data-active={mode===id}><Image src={image} alt="" fill priority={id==="stays"} sizes="100vw" className={styles.marketHeroImage}/></div>)}
      </div>
      {header}
      <div className={styles.marketHeroContent}>
        <div className={styles.marketHeroCopy}>
          {brand}
          <p className={styles.marketHeroMotto}>IDEAS TO IMPACT · POWERED BY TECHNOLOGY</p>
          <p className={styles.marketHeroTitle}>{current[2]}</p>
          <p className={styles.marketHeroDetail}>{current[3]}</p>
        </div>
        <div className={styles.heroProgress} aria-label="Hero slideshow">
          {heroSlides.map(([id,label])=><button type="button" key={id} aria-label={"Show "+label} aria-pressed={id===mode} onClick={()=>select(id)}><span className={styles.heroProgressTrack}>{id===mode&&<span key={mode} className={styles.heroProgressFill} data-paused={paused||hovered||reduced}/>}</span></button>)}
          <button type="button" className={styles.heroPause} onClick={()=>setPaused(value=>!value)} disabled={reduced}>{paused||reduced?"Play":"Pause"}</button>
        </div>
      </div>
    </section>
    <div className={styles.searchDock} onPointerDown={()=>setPaused(true)} onFocusCapture={()=>setPaused(true)}>
      <HomepageSearchConsole countries={countries} mode={mode} onModeChange={select}/>
    </div>
  </>;
}
