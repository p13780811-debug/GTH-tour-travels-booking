"use client";

import {useEffect, useId, useRef, useState, type ReactNode} from "react";
import {ChevronLeft, ChevronRight} from "lucide-react";

export default function HotelRail({label, children}: {label:string; children:ReactNode}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({back:false, next:false});
  useEffect(() => {
    const rail = root.current?.firstElementChild;
    if (!rail) return;
    function measure() {
      if (!rail) return;
      const offset = Math.abs(rail.scrollLeft);
      const back = offset > 1;
      const next = offset + rail.clientWidth < rail.scrollWidth - 1;
      setEdges(old => old.back === back && old.next === next ? old : {back,next});
    }
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    measure();
    rail.addEventListener("scroll", measure, {passive:true});
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", measure);
    };
  }, [children]);

  function move(direction:number) {
    const rail = root.current?.firstElementChild;
    if (!rail) return;
    const rtl = getComputedStyle(rail).direction === "rtl";
    const step = Math.max(rail.firstElementChild?.clientWidth ?? 0, rail.clientWidth * .85);
    rail.scrollBy({left:direction * step * (rtl ? -1 : 1), behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  }

  return <div ref={root} id={id} className="relative min-w-0">
    {children}
    {([-1,1] as const).map(direction => {
      const back = direction < 0;
      if (!(back ? edges.back : edges.next)) return null;
      const Icon = back ? ChevronLeft : ChevronRight;
      return <button key={direction} type="button" aria-controls={id}
        aria-label={(back ? "Previous " : "Next ") + label}
        onClick={()=>move(direction)}
        className={"absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-lg hover:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-[var(--gold)] "+(back?"start-0":"end-0")}>
        <Icon className="rtl:rotate-180" aria-hidden="true"/>
      </button>;
    })}
  </div>;
}
