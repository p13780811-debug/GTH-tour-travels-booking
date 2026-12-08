import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("Kiwi results uses exact owner-generated public widget contract", () => {
  const source = read("src/components/flights/KiwiFlightResults.tsx");
  const url = new URL(source.match(/KIWI_RESULTS_WIDGET_URL = "([^"]+)"/)[1]);
  assert.equal(url.origin + url.pathname, "https://tpwidg.com/content");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    currency: "inr", trs: "504342", shmarker: "417668.gth_flights_kiwiworld",
    powered_by: "true", locale: "en", stops: "0", show_header: "false", limit: "6",
    primary_color: "0c75ff", results_background_color: "FFFFFF", form_background_color: "FFFFFF",
    campaign_id: "111", promo_id: "4478",
  });
  assert.match(source, /script\.onload = inspect/);
  assert.match(source, /observer\.disconnect\(\)/);
  assert.match(source, /window\.clearTimeout\(timeout\)/);
  assert.doesNotMatch(source, /dangerouslySetInnerHTML|document\.write|NEXT_PUBLIC_.*KEY/);
});

test("web and app choose Kiwi only as a separate explicit landing view", () => {
  for (const [file, path] of [["src/app/flights/page.tsx", "/flights"], ["src/app/app/flights/page.tsx", "/app/flights"]]) {
    const page = read(file);
    assert.ok(page.includes('href="' + path + '?engine=kiwi#additional-flight-search"'));
    assert.ok(page.includes('const isKiwiView=!isResultsView&&!view.showForm&&query.engine==="kiwi";'));
    assert.ok(page.includes('isKiwiView?<KiwiFlightResults returnPath="' + path + '"/>:view.showForm?'));
    assert.match(page, /<AviasalesWhiteLabel/);
    assert.match(page, /<FlightArrivalMarketplace/);
  }
  assert.doesNotMatch(read("src/app/layout.tsx"), /KiwiFlightResults|gth_flights_kiwiworld/);
});
