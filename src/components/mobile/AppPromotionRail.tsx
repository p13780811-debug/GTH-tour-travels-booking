"use client";

import {useId,useRef,useState,type KeyboardEvent,type ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import styles from "./AppPromotionRail.module.css";

import type {PromotionHref} from "@/lib/mobile/partner-promotions";
export type PromotionCard={
 id:string;tag:string;title:string;description:string;cta:string;
 href:PromotionHref;
 image:{src:string;alt:string};
};

function PromotionCTA({card,descriptionId}:{card:PromotionCard;descriptionId:string}){
 const body=<>{card.cta}<ArrowUpRight aria-hidden="true" size={17}/></>;
 const className="gth-btn-gold "+styles.cta;
 // A same-page booking jump must not refetch or reset the existing search.
 return card.href.startsWith("#")
  ? <a href={card.href} className={className} aria-describedby={descriptionId}>{body}</a>
  : <Link href={card.href} className={className} prefetch={false} aria-describedby={descriptionId}>{body}</Link>;
}

/** Scroll is always user-initiated: swipe, keyboard, or a labelled dot. */
export default function AppPromotionRail({cards,disclosure,children}:{cards:readonly PromotionCard[];disclosure:string;children?:ReactNode}){
 const uid=useId();
 const rail=useRef<HTMLUListElement>(null);
 const [active,setActive]=useState(0);

 function moveTo(index:number){
  const list=rail.current,card=list?.children.item(index);
  if(!list||!(card instanceof HTMLElement))return;
  list.scrollBy({
   left:card.getBoundingClientRect().left-list.getBoundingClientRect().left-list.clientLeft-Number.parseFloat(getComputedStyle(list).scrollPaddingLeft||"0"),
   behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",
  });
 }
 function onScroll(){
  const list=rail.current;
  if(!list)return;
  const maximum=list.scrollWidth-list.clientWidth;
  if(maximum>2&&list.scrollLeft>=maximum-2){setActive(cards.length-1);return;}
  const left=list.getBoundingClientRect().left+list.clientLeft+Number.parseFloat(getComputedStyle(list).scrollPaddingLeft||"0");
  let closest=0,distance=Infinity;
  Array.from(list.children).forEach((child,index)=>{
   const gap=Math.abs(child.getBoundingClientRect().left-left);
   if(gap<distance){closest=index;distance=gap;}
  });
  setActive(closest);
 }
 function onKeys(event:KeyboardEvent<HTMLUListElement>){
  if(event.target!==event.currentTarget)return;
  let next:number;
  switch(event.key){
   case "ArrowLeft": next=Math.max(0,active-1);break;
   case "ArrowRight": next=Math.min(cards.length-1,active+1);break;
   case "Home": next=0;break;
   case "End": next=cards.length-1;break;
   default:return;
  }
  event.preventDefault();
  moveTo(next);
 }
 if(!cards.length)return null;
 return <section aria-labelledby={uid+"-title"} aria-roledescription="carousel" className={styles.section} data-app-promotions>
  <div className={styles.inset}>
   <h2 id={uid+"-title"} className={styles.heading}>Partner promotions</h2>
   <p id={uid+"-disclosure"} className={styles.disclosure}>{disclosure}</p>
  </div>
  <ul ref={rail} id={uid+"-rail"} className={styles.rail} data-single-card={cards.length===1?"true":undefined} aria-label="Browse partner journeys" tabIndex={cards.length>1?0:undefined} onScroll={onScroll} onKeyDown={onKeys}>
   {cards.map((card,index)=><li key={card.id} id={uid+"-card-"+index} className={styles.slide}>
    <article className={styles.card} aria-labelledby={uid+"-card-title-"+index}>
     <div className={styles.image}>
      <Image src={card.image.src} alt={card.image.alt} fill unoptimized loading="lazy" sizes="(max-width:640px) 85vw,(max-width:980px) 75vw,704px" className={styles.photo}/>
     </div>
     <div className={styles.body}>
      <div className={styles.labels}><span className={styles.badge}>Promotion</span><span className={styles.tag}>{card.tag}</span></div>
      <h3 id={uid+"-card-title-"+index} className={styles.title}>{card.title}</h3>
      <p className={styles.description}>{card.description}</p>
      <PromotionCTA card={card} descriptionId={uid+"-disclosure"}/>
     </div>
    </article>
   </li>)}
  </ul>
  <div className={styles.inset}>
   {cards.length>1&&<div className={styles.dots} role="group" aria-label="Choose a partner promotion">
    {cards.map((card,index)=><button key={card.id} type="button" className={styles.dot} aria-controls={uid+"-card-"+index} aria-label={`Show promotion ${index+1}: ${card.title}`} aria-current={active===index?"true":undefined} onClick={()=>moveTo(index)}><span aria-hidden="true"/></button>)}
   </div>}
   {children}
  </div>
 </section>;
}
