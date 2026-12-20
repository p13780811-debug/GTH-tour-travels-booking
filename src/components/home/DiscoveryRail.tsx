"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export default function DiscoveryRail({ children, credits }: { children: ReactNode; credits: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const update = () => {
      const start = list.scrollLeft <= 1;
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, []);

  function move(direction: number) {
    const list = rail.current;
    if (!list || list.children.length < 2) return;
    const step = list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
    list.scrollBy({
      left: direction * step * Math.max(1, Math.floor(list.clientWidth / step)),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  const arrow = "grid size-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--text)] disabled:opacity-40 enabled:cursor-pointer enabled:hover:border-[var(--gold)]";
  return (
    <section aria-labelledby="discover-title" className="relative min-w-0 bg-[var(--bg)] py-2">
      <div className="mx-auto min-w-0 max-w-7xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="discover-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Where to next?</h2>
          {!(edges.start && edges.end) && <div className="flex gap-2">
            <button className={arrow} type="button" aria-label="Previous picks" aria-controls="home-picks" disabled={edges.start} onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
            <button className={arrow} type="button" aria-label="Next picks" aria-controls="home-picks" disabled={edges.end} onClick={() => move(1)}><ChevronRight aria-hidden /></button>
          </div>}
        </div>
        <ul id="home-picks" ref={rail} className="flex snap-x snap-mandatory gap-4 overflow-x-auto scrollbar-hide overflow-y-hidden overscroll-x-contain pb-2">
          {children}
        </ul>
        <div className="[&_details]:text-[var(--text-soft)] [&_details]:mt-0">{credits}</div>
      </div>
    </section>
  );
}
