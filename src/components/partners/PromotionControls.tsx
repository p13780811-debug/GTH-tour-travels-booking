"use client";

import { useEffect, useRef, useState } from "react";
import type { Placement } from "@/lib/partners/spotlight";
import styles from "./spotlight.module.css";

type AnalyticsWindow = Window & { gtag?: (kind: "event", name: string, data: Record<string, unknown>) => void };
function send(card: HTMLElement, placement: Placement, event: "select_promotion" | "view_promotion") {
  const promotion_id = card.dataset.promotion;
  const promotion_name = card.dataset.name;
  if (!promotion_id || !promotion_name) return;
  const promotion = { promotion_id, promotion_name, creative_slot: placement };
  (window as AnalyticsWindow).gtag?.("event", event, {
    ...promotion, items: [{ ...promotion, item_id: promotion_id, item_name: promotion_name }],
    transport_type: "beacon",
  });
}

export default function PromotionControls({ placement }: { placement: Placement }) {
  const controls = useRef<HTMLDivElement>(null);
  const move = useRef<(direction: number) => void>(() => {});
  const [paused, setPaused] = useState(false);
  const [bounds, setBounds] = useState({ start: true, end: true });
  useEffect(() => {
    const section = controls.current?.closest<HTMLElement>("[data-partner-spotlight]");
    const rail = section?.querySelector<HTMLElement>("[data-offer-rail]");
    const strip = section?.querySelector<HTMLElement>("[data-brand-strip]");
    if (!rail || !strip || !section) return;
    const cards = Array.from(rail.querySelectorAll<HTMLElement>("[data-promotion]"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncBounds() {
      const start = rail!.scrollLeft <= 2;
      const end = rail!.scrollWidth - rail!.clientWidth - rail!.scrollLeft <= 2;
      setBounds(old => old.start === start && old.end === end ? old : { start, end });
    }
    let timer = 0;
    function syncSchedule() {
      const now = Date.now();
      let next = Infinity;
      for (const card of cards) {
        const start = Date.parse(card.dataset.start!);
        const end = card.dataset.end ? Date.parse(card.dataset.end) : Infinity;
        card.hidden = now < start || now >= end;
        for (const brand of strip!.querySelectorAll<HTMLElement>("[data-brand]")) {
          if (brand.dataset.brand === card.dataset.promotion) brand.hidden = card.hidden;
        }
        if (start > now) next = Math.min(next, start);
        if (end > now) next = Math.min(next, end);
      }
      section!.hidden = cards.every(c => c.hidden);
      syncBounds();
      if (Number.isFinite(next)) timer = window.setTimeout(syncSchedule, Math.min(next - now, 2147483647));
    }
    function seek(direction: number) {
      const visible = cards.filter(c => !c.hidden);
      if (!visible.length) return;
      const offsets = visible.map(c => c.offsetLeft - visible[0].offsetLeft);
      const left = rail!.scrollLeft;
      const target = direction > 0 ? offsets.find(x => x > left + 3) ?? rail!.scrollWidth
        : [...offsets].reverse().find(x => x < left - 3) ?? 0;
      rail!.scrollTo({ left: target, behavior: motion.matches ? "instant" : "smooth" });
    }
    move.current = seek;
    function keyboard(e: KeyboardEvent) {
      if (e.target !== rail || !["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Home" || e.key === "End") rail!.scrollTo({ left: e.key === "Home" ? 0 : rail!.scrollWidth, behavior: "instant" });
      else seek(e.key === "ArrowRight" ? 1 : -1);
    }
    function clicked(event: MouseEvent) {
      if (event.type === "auxclick" ? event.button !== 1 : event.button !== 0) return;
      const anchor = event.target instanceof Element && event.target.closest("a[data-promotion-link]");
      const card = anchor && anchor.closest<HTMLElement>("[data-promotion]");
      if (card && !card.hidden) send(card, placement, "select_promotion");
    }
    function pauseOnTouch(e: PointerEvent) { if (e.pointerType === "touch") setPaused(true); }
    const seen = new Set<Element>();
    const impressions = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const card = entry.target as HTMLElement;
        if (!card.hidden && entry.isIntersecting && entry.intersectionRatio >= 0.5 && !seen.has(card)) {
          seen.add(card); send(card, placement, "view_promotion"); impressions.unobserve(card);
        }
      }
    }, { threshold: 0.5 });
    const resize = new ResizeObserver(syncBounds);
    syncSchedule();
    for (const c of cards) impressions.observe(c);
    resize.observe(rail);
    rail.addEventListener("scroll", syncBounds, { passive: true });
    rail.addEventListener("keydown", keyboard);
    rail.addEventListener("click", clicked);
    rail.addEventListener("auxclick", clicked);
    strip.addEventListener("pointerdown", pauseOnTouch, { passive: true });
    return () => {
      clearTimeout(timer); impressions.disconnect(); resize.disconnect();
      rail.removeEventListener("scroll", syncBounds); rail.removeEventListener("keydown", keyboard);
      rail.removeEventListener("click", clicked); rail.removeEventListener("auxclick", clicked);
      strip.removeEventListener("pointerdown", pauseOnTouch);
    };
  }, [placement]);
  return <div ref={controls} className={styles.controls} data-pause={paused}>
    <button type="button" aria-label={paused ? "Play brand strip" : "Pause brand strip"} aria-pressed={paused}
      className={styles.pause} onClick={() => setPaused(v => !v)}>{paused ? "Play" : "Pause"}</button>
    <button type="button" aria-label="Previous partner" aria-controls={"offers-" + placement}
      disabled={bounds.start} onClick={() => move.current(-1)}>←</button>
    <button type="button" aria-label="Next partner" aria-controls={"offers-" + placement}
      disabled={bounds.end} onClick={() => move.current(1)}>→</button>
  </div>;
}
