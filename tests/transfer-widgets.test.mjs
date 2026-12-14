import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("airport transfer page connects the full journey hub, supplier tools and route planner", () => {
  const page = read("src/app/transfers/page.tsx");
  assert.match(page, /TransferProviderWidgets/);
  assert.match(page, /AirportJourneyServices/);
  assert.match(page, /TransportPlanner mode="transfer"/);
  assert.match(page, /canonical: "\/transfers"/);
  assert.match(page, /external provider/);
  assert.doesNotMatch(page, /Math\.random|guaranteed fares|instant booking confirmed/i);
});

test("owner-generated transfer widgets retain exact tracking, unrestricted vehicle search and compact configuration", () => {
  const code = read("src/components/travel/TransferProviderWidgets.tsx");
  assert.equal((code.match(/https:\/\/tpwidg\.com\/content\?/g) || []).length, 4);
  for (const id of ["trs=504342", "shmarker=417668", "campaign_id=22&promo_id=1504", "campaign_id=1&promo_id=3879", "campaign_id=627&promo_id=8951"]) {
    assert.match(code, new RegExp(id));
  }
  assert.doesNotMatch(code, /transfer_options=MCR|transfer_options_limit=10|disable_currency_selector=true/);
  assert.match(code, /b_faq=false/);
  const urls=(code.match(/https:\/\/tpwidg\.com\/content\?[^"\s]+/g)||[]).map(url=>new URL(url));
  const find=(id)=>urls.find(url=>url.searchParams.get("promo_id")===id);
  for(const [id,campaign,marker] of [["1504","22","417668.gth_transfers_intui"],["4674","22","417668.gth_transfers_intui"],["3879","1","417668.gth_transfers_kiwitaxi"],["8951","627","417668"]]){
    const url=find(id);assert.ok(url);assert.equal(url.protocol,"https:");assert.equal(url.hostname,"tpwidg.com");
    assert.equal(url.searchParams.get("trs"),"504342");assert.equal(url.searchParams.get("campaign_id"),campaign);
    assert.equal(url.searchParams.get("shmarker"),marker);assert.equal(url.searchParams.get("powered_by"),"true");
  }
  const kiwi=find("3879").searchParams;assert.equal(kiwi.get("currency"),"USD");assert.equal(kiwi.get("disable_currency_selector"),"false");assert.equal(kiwi.get("hide_form_extras"),"false");assert.equal(kiwi.get("hide_external_links"),"false");
  const full=find("1504").searchParams;assert.equal(full.get("color_scheme"),"basic");
  for(const [key,value] of full)if(key.startsWith("b_"))assert.equal(value,"false");
  assert.equal(find("4674").searchParams.get("plain"),"true");
  assert.match(code,/id="transfer-widget-compact"/);
  assert.match(code, /currency=USD/);
  assert.match(code, /show_header=true/);
  assert.match(code, /GTH Mobility · Private Transfer Options/);
  assert.match(code, /GTH Mobility · Airport Transfers/);
  assert.match(code, /active === "additional"/);
});

test("third-party scripts are limited to transfer page and cleaned up on view switch", () => {
  const code = read("src/components/travel/TransferProviderWidgets.tsx");
  assert.match(code, /"use client"/);
  assert.match(code, /document\.createElement\("script"\)/);
  assert.match(code, /mount\.appendChild\(script\)/);
  assert.match(code, /mount\.replaceChildren\(\)/);
  assert.match(code, /script\.onerror/);
  assert.match(code, /aria-pressed/);
  assert.match(code, /rel="noopener noreferrer sponsored"/);
  assert.doesNotMatch(code, /dangerouslySetInnerHTML|eval\(|document\.write|NEXT_PUBLIC_.*KEY|localStorage/);
  assert.doesNotMatch(read("src/app/layout.tsx"), /tpwidg\.com/);
  assert.doesNotMatch(read("src/app/flights/page.tsx"), /tpwidg\.com/);
});

test("booking disclosure never claims first-party fare availability or confirmation", () => {
  const page = read("src/app/transfers/page.tsx");
  const widget = read("src/components/travel/TransferProviderWidgets.tsx");
  assert.match(page, /does not dispatch vehicles, guarantee availability, or process transport reservations/);
  assert.match(widget, /Confirm your pickup location, travel date, price and booking terms before payment/);
  assert.match(widget, /Select your pickup, drop-off, and passengers below to check live availability/);
});


test("airport extras connect only known internal routes, approved affiliate URLs or genuine provider pages", () => {
  const source = read("src/components/travel/AirportJourneyServices.tsx");
  for (const route of ["/flights", "/transfers", "/cars", "/hotels", "/tours", "/activities", "/destinations", "/bus", "/train", "/insurance"]) {
    if (route === "/transfers") assert.match(source, /#transfer-provider-heading/);
    else assert.ok(source.includes('href: "' + route + '"'), route);
  }
  assert.match(source, /https:\/\/airhelp\.tpo\.lv\/W9baN8JY/);
  assert.match(source, /https:\/\/tpo\.lv\/GFuzmgYk/);
  assert.match(source, /href: "\/cars"/);
  assert.match(source, /https:\/\/gettransfer\.tpo\.lv\/jpv6nsqO/);
  assert.match(source, /https:\/\/compensair\.tpo\.lv\/s1kibgeh/);
  assert.match(source, /https:\/\/radicalstorage\.tpo\.lv\/iDuI1UD0/);
  assert.match(source, /https:\/\/yesim\.tpo\.lv\/yZBVdtqT/);
  assert.match(source, /https:\/\/www\.prioritypass\.com\/en-GB\/airport-lounges/);
  assert.match(source, /Independent provider links above are not represented as approved GTH network referral campaigns/);
  assert.match(source, /service.kind === "provider"/);
  assert.match(source, /rel=\{service\.kind === "partner" \? "noopener noreferrer sponsored"/);
  assert.doesNotMatch(source, /Math\.random|live guaranteed|booked successfully/i);
});


test("lazy transfer mount cancels discarded effect work before inserting supplier script", () => {
  const code = read("src/components/travel/TransferProviderWidgets.tsx");
  assert.match(code, /const current = \(\) => !disposed && host\.current === mount && activeRef\.current === active/);
  assert.match(code, /queueMicrotask\(\(\) => \{\s*if \(!current\(\)\) return;[^]+mount\.appendChild\(script\);/);
  assert.match(code, /return \(\) => \{\s*disposed = true;[^]+observer\.disconnect\(\);[^]+mount\.replaceChildren\(\);/);
  assert.match(code, /<div key=\{active\} ref=\{host\}/);
  assert.match(code, /if \(current\(\) && !hasSupplierContent\(\)\) setLoadState\("error"\);\s*\}, 15000\)/);
});
