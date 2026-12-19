"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {ChevronLeft,ChevronRight,Pause,Play} from "lucide-react";
import styles from "./MarketplaceRail.module.css";

function advance(node:HTMLDivElement,direction:number){
  const first=node.children[0],second=node.children[1];
  if(!second)return;
  const step=Math.abs(second.getBoundingClientRect().left-first.getBoundingClientRect().left);
  const max=node.scrollWidth-node.clientWidth;
  if(!step||max<=1)return;
  const page=Math.max(1,Math.round(node.clientWidth/step))*step;
  const x=Math.abs(node.scrollLeft);
  const target=direction>0&&x>=max-1?0:direction<0&&x<=1?max:x+direction*page;
  node.scrollTo({left:getComputedStyle(node).direction==="rtl"?-target:target,
    behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
}

export default function MarketplaceRail({title,rotate=false,children}:{title:string;rotate?:boolean;children:ReactNode}){
  const track=useRef<HTMLDivElement>(null);
  const [paused,pause]=useState(false);
  const [overflow,setOverflow]=useState(false);
  useEffect(()=>{
    const node=track.current;
    if(!node)return;
    const observer=new ResizeObserver(()=>setOverflow(node.scrollWidth>node.clientWidth+1));
    observer.observe(node);
    if(node.firstElementChild)observer.observe(node.firstElementChild);
    return ()=>observer.disconnect();
  },[children]);
  useEffect(()=>{
    const node=track.current;
    if(!node||!rotate||paused||!overflow)return;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const timer=setInterval(()=>{
      const rect=node.getBoundingClientRect();
      if(!motion.matches&&!document.hidden&&rect.bottom>0&&rect.top<innerHeight&&!node.parentElement?.matches(":hover,:focus-within"))advance(node,1);
    },6000);
    return ()=>clearInterval(timer);
  },[rotate,paused,overflow]);
  return <section className={styles.section} aria-label={title} data-nosnippet="">
    <div className={styles.head}>
      <h2>{title}</h2>
      {overflow&&<>
        {rotate&&<button type="button" className={styles.motion} aria-label={paused?"Resume rotation":"Pause rotation"} onClick={()=>pause(!paused)}>
          {paused?<Play size={17}/>:<Pause size={17}/>}
        </button>}
        {[-1,1].map(direction=><button key={direction} type="button" aria-label={(direction<0?"Previous ":"Next ")+title}
          onClick={()=>track.current&&advance(track.current,direction)}>
          {direction<0?<ChevronLeft/>:<ChevronRight/>}
        </button>)}
      </>}
    </div>
    <div ref={track} className={rotate?styles.promos:styles.cards} onTouchStart={()=>pause(true)}>{children}</div>
  </section>;
}
