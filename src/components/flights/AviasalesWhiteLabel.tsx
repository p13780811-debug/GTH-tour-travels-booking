"use client";

import { useEffect } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";

/**
 * Original Travelpayouts WL Web Widget #23459 integration.
 *
 * Supplier documentation places the module in the page document and expects
 * BOTH #tpwl-search and #tpwl-tickets there. Moving this into srcDoc or a
 * sandboxed iframe prevented the previously working form from rendering.
 *
 * Do not load this script globally in RootLayout. Only the Flights route owns
 * it; unload it and provider-tagged injected head styles on route teardown.
 */
export const WL_ID = 23459;
export const WL_SCRIPT = "https://tpwidg.com/wl_web/main.js?wl_id=23459";
const FALLBACK_SCRIPT = "https://tpwgts.com/wl_web/main.js?wl_id=23459";

function isSupplierHeadAsset(node: HTMLElement): boolean {
  if (!(node instanceof HTMLElement)) return false;
  if (node.tagName === "SCRIPT") {
    const src = (node as HTMLScriptElement).src;
    return src.startsWith("https://tpwidg.com/wl_web/") ||
      src.startsWith("https://tpwgts.com/wl_web/");
  }
  if (node.tagName === "LINK") {
    const href = (node as HTMLLinkElement).href;
    return /https:\/\/(?:[^/]*\.)?(?:tpwidg\.com|tpwgts\.com)\//.test(href) ||
      /(?:travelpayouts|tpwl|aviasales)/i.test(href);
  }
  if (node.tagName === "STYLE") {
    const css = node.textContent || "";
    return /(?:tpwl|travelpayouts|aviasales|tpwgts|tpwidg)/i.test(css);
  }
  return false;
}

export default function AviasalesWhiteLabel({ isResultsView = false, resultsPath = "/flights" }: { isResultsView?: boolean; resultsPath?: "/flights" | "/app/flights" }) {
  useEffect(() => {
    let disposed = false;
    let currentScript: HTMLScriptElement | null = null;
    // Official TPWL Widget results URL. Without this setting, TPWL submits
    // /?flightSearch=... and displays our unrelated ecosystem homepage.
    // Keep the provider's results on this site's /flights route (preview-safe).
    const configuredWindow = window as typeof window & {
      TPWL_CONFIGURATION?: Record<string, unknown>;
    };
    const initialConfiguration = configuredWindow.TPWL_CONFIGURATION;
    const configuredResultsUrl = new URL(resultsPath, window.location.origin).href;
    configuredWindow.TPWL_CONFIGURATION = {
      ...initialConfiguration,
      resultsURL: configuredResultsUrl,
    };
    const supplierAssets = new Set<HTMLElement>();
    // Snapshot BEFORE loading the vendor. Modern Next.js route CSS belongs to
    // the app and must never be removed during a flight widget teardown.
    const originalHeadStyles = new Set<HTMLElement>(
      Array.from(document.head.querySelectorAll<HTMLElement>('style, link[rel="stylesheet"]')),
    );

    // Verified in a real 1366px Chrome A/B test: the WL injects an anonymous
    // ~190KB CSS Modules bundle whose unlayered rules override GTH's Tailwind
    // utilities (md:hidden, flex, padding, etc.). In the existing Tailwind
    // 'base' layer those same supplier rules keep working without overriding
    // GTH utilities. This is NOT a new manual stylesheet or global CSS edit.
    function lowerPriorityForSupplierBundle(node: HTMLElement) {
      if (!(node instanceof HTMLStyleElement)) return;
      if (node.dataset.gthTpwlLayered === "base") return;
      const css = node.textContent || "";
      if (css.length < 50_000 || !css.includes(".Modal-module__root___")) return;
      node.dataset.gthTpwlLayered = "base";
      node.textContent = "@layer base {" + css + "}";
    }

    function isNextAppStylesheet(node: HTMLElement) {
      if (node.tagName === "STYLE") {
        return node.hasAttribute("data-next-hide-fouc") ||
          node.hasAttribute("data-nextjs") || node.hasAttribute("data-n-href");
      }
      if (node.tagName !== "LINK") return false;
      const link = node as HTMLLinkElement;
      return link.href.includes("/_next/") ||
        link.hasAttribute("data-precedence") ||
        link.hasAttribute("data-n-p") ||
        link.hasAttribute("data-n-href");
    }

    // The vendor may insert styles into the global document while active.
    // Track only recognizable supplier assets; never delete Next.js/theme CSS.
    const headObserver = new MutationObserver((records) => {
      for (const record of records) {
        // Some versions append an empty style node and populate it later.
        if (record.target instanceof HTMLStyleElement) {
          lowerPriorityForSupplierBundle(record.target);
        }
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          lowerPriorityForSupplierBundle(node);
          if (isSupplierHeadAsset(node)) {
            supplierAssets.add(node);
            continue;
          }
          // Vendors may insert anonymous <style> blocks with generic selectors
          // instead of putting "tpwl" in their content. They are tracked by
          // insertion time and removed ONLY on widget unmount. Never collect
          // Next.js stylesheets or styles already in the document.
          if (!originalHeadStyles.has(node) &&
              (node.tagName === "STYLE" ||
                (node.tagName === "LINK" &&
                 (node as HTMLLinkElement).rel === "stylesheet")) &&
              !isNextAppStylesheet(node)) {
            supplierAssets.add(node);
          }
        }
      }
    });
    headObserver.observe(document.head, { childList: true, subtree: true, characterData: true });

    // Only used to avoid initializing a second vendor copy after a partial load.
    // No GTH PRO loading/error state or polling: the supplier owns its search UI.
    function hasProviderContent() {
      return ["tpwl-search", "tpwl-tickets"].some((id) => {
        const target = document.getElementById(id);
        return Boolean(target?.childElementCount || target?.textContent?.trim());
      });
    }

    let fallbackTimer: number | undefined;

    // Use the existing global button class for recognizable native widget CTAs.
    // Do not replace supplier nodes, stylesheets, event handlers or price labels.
    const themed = new Set<HTMLElement>();
    const actionLabel = /^(?:search(?: flights)?|find flights|select(?: flight| ticket)?|buy(?: ticket)?|book(?: now| flight)?|view deal)$/i;
    function syncWidgetButtons() {
      for (const id of ["tpwl-search", "tpwl-tickets"]) {
        const mount = document.getElementById(id);
        if (!mount) continue;
        for (const node of mount.querySelectorAll<HTMLElement>('button, a[href], [role="button"]')) {
          const label = (node.getAttribute("aria-label") || node.textContent || "").trim().replace(/\s+/g, " ");
          const isSearchSubmit = id === "tpwl-search" && node.matches('button[type="submit"]');
          if (!isSearchSubmit && !actionLabel.test(label)) {
            if (themed.delete(node)) node.classList.remove("gth-btn-gold");
            continue;
          }
          if (!node.classList.contains("gth-btn-gold")) {
            node.classList.add("gth-btn-gold");
            themed.add(node);
          }
        }
      }
      for (const node of themed) if (!node.isConnected) themed.delete(node);
    }
    let themeFrame: number | undefined;
    const widgetObserver = new MutationObserver(() => {
      if (themeFrame !== undefined || disposed) return;
      themeFrame = window.requestAnimationFrame(() => {
        themeFrame = undefined;
        if (!disposed) syncWidgetButtons();
      });
    });
    for (const id of ["tpwl-search", "tpwl-tickets"]) {
      const mount = document.getElementById(id);
      if (mount) widgetObserver.observe(mount, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "type", "class"] });
    }
    syncWidgetButtons();

    function load(url: string, canRetry: boolean) {
      if (disposed) return;
      const script = document.createElement("script");
      script.type = "module";
      script.async = true;
      script.src = url;
      script.setAttribute("data-gth-white-label", String(WL_ID));
      currentScript = script;
      script.onerror = () => {
        script.remove();
        if (disposed) return;
        // A supplier module can build its UI before a later subresource fails.
        // Never start a SECOND TPWL instance over an already rendered form.
        if (hasProviderContent()) {
          return;
        }
        if (canRetry) {
          // Allow asynchronous UI rendering to finish before the fallback CDN;
          // two live White Label instances can inject duplicate global styles.
          fallbackTimer = window.setTimeout(() => {
            if (disposed) return;
            if (!hasProviderContent()) load(FALLBACK_SCRIPT, false);
          }, 1200);
        }
      };
      document.head.appendChild(script);
    }

    load(WL_SCRIPT, true);
    return () => {
      disposed = true;
      // Restore the previously registered configuration for other route tools;
      // never clear a configuration that another component replaced meanwhile.
      if (configuredWindow.TPWL_CONFIGURATION?.resultsURL === configuredResultsUrl) {
        if (initialConfiguration === undefined) delete configuredWindow.TPWL_CONFIGURATION;
        else configuredWindow.TPWL_CONFIGURATION = initialConfiguration;
      }
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
      headObserver.disconnect();
      widgetObserver.disconnect();
      if (themeFrame !== undefined) window.cancelAnimationFrame(themeFrame);
      for (const node of themed) node.classList.remove("gth-btn-gold");
      if (currentScript) {
        currentScript.onload = null;
        currentScript.onerror = null;
        currentScript.remove();
      }
      // Only provider-tagged CSS/scripts; preserve every global stylesheet.
      for (const asset of supplierAssets) {
        if (!originalHeadStyles.has(asset) && !isNextAppStylesheet(asset) &&
            (isSupplierHeadAsset(asset) || asset.tagName === "STYLE" ||
             (asset.tagName === "LINK" &&
              (asset as HTMLLinkElement).rel === "stylesheet"))) asset.remove();
      }
    };
  }, [resultsPath]);

  return (
    <section id="flight-search" aria-labelledby="flight-white-label-heading"
      className="mt-4 w-full min-w-0 scroll-mt-24">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0 sm:p-5">
        <h2 id="flight-white-label-heading" className="sr-only">
          {isResultsView ? "Flight results" : "Find flights for your trip"}
        </h2>
        <div id="tpwl-search"
          className="min-h-24 min-w-0 max-w-full max-md:mx-[calc(50%_-_50vw)] max-md:w-screen max-md:max-w-none max-md:overflow-visible max-md:[&>*]:max-w-full max-md:[&_iframe]:block max-md:[&_iframe]:w-full max-md:[&_iframe]:border-0 [&_iframe]:max-w-full"
          aria-label="GTH Global Booking Engine flight search form" />
        {!isResultsView&&<p className="mt-2 text-xs text-[var(--text-soft)]">For flights only, leave the supplier&apos;s Show hotels checkbox unchecked.</p>}
      </div>
      {/* TPWL owns the real results grid and filter sidebar. Give it the full
          available desktop width; never synthesize prices or duplicate filters. */}
      <div id="tpwl-tickets" data-gth-flight-results
        className="mt-4 w-full min-w-0 max-w-full max-md:mx-[calc(50%_-_50vw)] max-md:w-screen max-md:max-w-none max-md:overflow-visible max-md:[&>*]:max-w-full max-md:[&_iframe]:block max-md:[&_iframe]:w-full max-md:[&_iframe]:border-0 [&_iframe]:max-w-full"
        aria-label="Flight search results and provider filters" />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
        <p className="flex max-w-2xl items-start gap-2 text-xs leading-5 text-[var(--text-soft)]">
          <ShieldCheck className="mt-1 shrink-0" size={15} aria-hidden="true" />
          Flight results are provided by independent ticket sellers.
        </p>
        <a href="/flights/out/aviasales" target="_blank" rel="noopener noreferrer sponsored"
          className="gth-btn inline-flex items-center gap-2">
          Continue flight search <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
