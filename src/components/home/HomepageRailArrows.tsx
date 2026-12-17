"use client";

import {ChevronLeft,ChevronRight} from "lucide-react";
import {useEffect,useState} from "react";
import styles from "./FlagshipHome.module.css";

/** Same circular controls as the original discovery rail, with responsive
 * edge state and updates when supplier cards arrive or a filter changes. */
export default function HomepageRailArrows({railId,label}:{railId:string;label:string}){
  const [edges,setEdges]=useState({start:true,end:true});
  useEffect(()=>{
    const rail=document.getElementById(railId);
    if(!rail)return;
    function update(){
      if(!rail)return;
      const start=rail.scrollLeft<=1,end=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;
      setEdges(old=>old.start===start&&old.end===end?old:{start,end});
    }
    const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(update);
    function observe(){
      if(!rail)return;
      resize?.disconnect();
      resize?.observe(rail);
      for(const child of Array.from(rail.children))resize?.observe(child);
      update();
    }
    const mutation=new MutationObserver(observe);
    mutation.observe(rail,{childList:true});
    rail.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    observe();
    return ()=>{mutation.disconnect();resize?.disconnect();rail.removeEventListener("scroll",update);window.removeEventListener("resize",update);};
  },[railId]);
  function move(direction:number){
    const rail=document.getElementById(railId);
    if(!rail)return;
    const first=rail.children[0],second=rail.children[1];
    const step=first&&second?Math.abs(second.getBoundingClientRect().left-first.getBoundingClientRect().left):rail.clientWidth;
    const distance=step>0?step*Math.max(1,Math.floor(rail.clientWidth/step)):rail.clientWidth;
    rail.scrollBy({left:direction*distance,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  // A row that fits its container needs no controls at all: hide the pair instead
  // of leaving two dead 44px circles that only look disabled.
  const fits=edges.start&&edges.end;
  return <div className={styles.railArrows} role="group" data-overflow={!fits} data-fits={fits} hidden={fits} aria-label={label+" scroll controls"}>
    <button type="button" className={styles.railArrow} aria-label={"Previous "+label} aria-controls={railId} disabled={edges.start} onClick={()=>move(-1)}><ChevronLeft aria-hidden="true"/></button>
    <button type="button" className={styles.railArrow} aria-label={"Next "+label} aria-controls={railId} disabled={edges.end} onClick={()=>move(1)}><ChevronRight aria-hidden="true"/></button>
  </div>;
}
