"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Heart,MapPin} from "lucide-react";
import styles from "./DestinationSightCarousel.module.css";

type Card={id:string;title:string;image:string;category:string;href:string};
function Sight({card,city,fail}:{card:Card;city:string;fail:()=>void}){
 const [saved,setSaved]=useState(false);
 const storageKey="gth:sight:"+card.id;
 useEffect(()=>{
  try{setSaved(localStorage.getItem(storageKey)==="1");}catch{/* Private browsing */}
 },[storageKey]);
 function toggle(){
  setSaved(!saved);
  try{
   if(saved)localStorage.removeItem(storageKey);
   else localStorage.setItem(storageKey,"1");
  }catch{/* Keep this selection in memory when storage is unavailable. */}
 }
 return <article className={styles.card}>
  <a href={card.href} target="_blank" rel="noopener noreferrer sponsored" className={styles.link}>
   <img src={card.image} alt="" loading="lazy" decoding="async" onError={fail} className={styles.photo}/>
   <span className={styles.badge}>{card.category}</span>
   <span className={styles.caption}>
    <span><MapPin size={14} aria-hidden/>{city}</span>
    <strong>{card.title}</strong>
    <span>Explore options <ChevronRight size={16} aria-hidden/></span>
   </span>
  </a>
  <button type="button" className={styles.save} aria-label={"Save "+card.title} aria-pressed={saved} onClick={toggle}>
   <Heart size={21} fill={saved?"currentColor":"none"} aria-hidden/>
  </button>
 </article>;
}

export default function DestinationSightCarousel({city,cards,flight}:{city:string;cards:Card[];flight?:boolean}){
 const rail=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState<string[]>([]);
 const [edges,setEdges]=useState({start:true,end:true});
 const visible=cards.filter(card=>!failed.includes(card.image));
 useEffect(()=>{
  const node=rail.current;
  if(!node)return;
  const update=()=>setEdges({start:node.scrollLeft<=1,end:node.scrollLeft+node.clientWidth>=node.scrollWidth-1});
  const observer=new ResizeObserver(update);
  observer.observe(node);
  node.addEventListener("scroll",update,{passive:true});
  update();
  return ()=>{observer.disconnect();node.removeEventListener("scroll",update);};
 },[visible.length]);
 function move(direction:number){
  const node=rail.current;
  if(!node||node.children.length<2)return;
  const step=node.children[1].getBoundingClientRect().left-node.children[0].getBoundingClientRect().left;
  node.scrollBy({left:direction*step,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 if(!visible.length)return null;
 return <section aria-label={"Top sights and experiences in "+city} className="min-w-0">
  <header className="mb-4 flex items-center justify-between gap-3">
   <h2 className="text-xl font-bold sm:text-2xl">Top sights in {city}</h2>
   {!(edges.start&&edges.end)&&<div className="flex gap-2">
    <button type="button" disabled={edges.start} aria-label="Previous sights" onClick={()=>move(-1)} className={styles.arrow}><ChevronLeft size={20}/></button>
    <button type="button" disabled={edges.end} aria-label="Next sights" onClick={()=>move(1)} className={styles.arrow}><ChevronRight size={20}/></button>
   </div>}
  </header>
  <div ref={rail} data-count={flight?visible.length:undefined} className={styles.rail}>
   {visible.map(card=><Sight key={card.id} card={card} city={city} fail={()=>setFailed(old=>[...old,card.image])}/>)}
  </div>
 </section>;
}
