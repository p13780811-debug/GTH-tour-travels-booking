"use client";
import { useReportWebVitals } from "next/web-vitals";
import type { NextWebVitalsMetric } from "next/app";

const targets: Record<string, number> = { LCP: 1800, CLS: 0, INP: 100 };
function report(metric: Pick<NextWebVitalsMetric, "name" | "value">) {
  const threshold = targets[metric.name];
  if (threshold === undefined) return;
  const analytics = window as Window & { gtag?: (command: string, name: string, params: object) => void };
  analytics.gtag?.("event", "web_vitals", { metric_name: metric.name, metric_value: metric.value,
    within_target: metric.name === "CLS" ? metric.value === 0 : metric.value < threshold,
    transport_type: "beacon" });
}
export default function PublicWebVitals() {
  useReportWebVitals(report);
  return null;
}
