import Image from "next/image";
import {isIllustrativeVisual} from "@/lib/destinations/visual-media";

function seedFor(identity:string){let seed=2166136261;for(const char of identity){seed=Math.imul(seed^char.codePointAt(0)!,16777619)>>>0;}return seed;}
const palettes=[["#c6e7ed","#fff3c5","#6fa6a4","#386e8d"],["#e5dcf2","#ffedc1","#8bb4a7","#4c7195"],["#b8dfd5","#fff0c6","#77a99a","#347a84"],["#c7def3","#ffdfab","#8eb5ab","#426a98"],["#f1d9c9","#fff2d2","#8ab5a7","#4f7a8f"]] as const;
/** Real city photo when available; otherwise original location-neutral editorial skyline.
 * The identity determines the composition, not an invented city landmark. */
export default function DestinationDirectoryVisual({visual,identity,title,sizes,className="object-cover"}:{visual:string|null;identity:string;title:string;sizes:string;className?:string}){
 if(!visual)return <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[var(--text-soft)]">Destination guide · Photo unavailable</div>;
 if(!isIllustrativeVisual(visual))return <Image src={visual} alt={title+" destination scenery"} fill loading="lazy" unoptimized={visual.startsWith("/images/locations/")} sizes={sizes} className={className}/>;
 let seed=seedFor(identity);const [sky,sun,ground,ink]=palettes[seed%palettes.length];
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 const buildings=Array.from({length:8},(_,index)=>({x:40+index*113,h:85+next()%190,w:68+next()%35,roof:next()%3}));
 const sunX=95+next()%770;
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 960 540" width="960" height="540" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
  <rect width="960" height="540" fill={sky}/><circle cx={sunX} cy="104" r="57" fill={sun}/>
  <path d="M0 291L155 176 290 278 454 158 640 285 800 182 960 290V540H0Z" fill={ground} opacity=".65"/>
  <path d="M0 388Q210 304 450 389T960 361V540H0Z" fill={ink} opacity=".62"/>
  {buildings.map((b,index)=><g key={index}><rect x={b.x} y={410-b.h} width={b.w} height={b.h} rx="5" fill={index%3===0?sun:ink} stroke={ink} strokeWidth="3"/>{b.roof===0?<path d={`M${b.x-5} ${410-b.h}l${b.w/2+5} -32 ${b.w/2+5} 32Z`} fill={ink}/>:b.roof===1?<rect x={b.x+b.w/3} y={397-b.h} width={b.w/3} height="13" fill={ink}/>:null}{Array.from({length:Math.floor(b.h/32)},(_,r)=><g key={r}>{[0,1].map(c=><rect key={c} x={b.x+13+c*(b.w/2)} y={424-b.h+r*31} width="14" height="17" rx="2" fill={index%3===0?ink:sun} opacity=".85"/>)}</g>)}</g>)}
  <path d="M0 416Q235 394 470 422T960 414V540H0Z" fill={ground}/><path d="M0 483Q235 440 470 480T960 465V540H0Z" fill={sun} opacity=".75"/>
  <path d="M0 500Q235 458 470 499T960 486" stroke={ink} strokeWidth="5" strokeDasharray="18 12" fill="none" opacity=".55"/>
 </svg>;
}
