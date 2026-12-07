import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("hotel landing page never manufactures hotel data or rates", () => {
  const page = read("src/app/hotels/HotelWorkspace.tsx");
  assert.doesNotMatch(page, /Math\.random|generateHotels|price\.toLocaleString\(\)/);
  assert.match(page, /hotelParamsFor\(1\)/);
  assert.match(page, /hotelParamsFor\(nextPage\)/);
  assert.match(page, /city:requestedCity,name:nameFilter/);
});

test("hotel results route renders the real listings component", () => {
  const page = read("src/app/hotels/results/page.tsx");
  assert.match(page, /<HotelResults scope=\{\{/);
  assert.match(page, /city, destination, name, country, category, sort, source/);
});

test("hotel API limits public projection and does not invent prices", () => {
  const route = read("src/app/api/hotels/route.ts");
  assert.doesNotMatch(route, /\.select\("\*"\)/);
  assert.doesNotMatch(route, /PEXELS_API_KEY|Math\.random/);
  assert.match(route, /safePartnerLink/);
});

test("hotel booking endpoint describes requests instead of confirmations", () => {
  const route = read("src/app/api/bookings/route.ts");
  assert.match(route, /request_received/);
  assert.match(route, /Check-in cannot be in the past/);
  assert.match(route, /enforceRateLimit/);
});

test("flight search fails closed and uses partner search safely", () => {
  const page = read("src/app/flights/page.tsx");
  const api = read("src/app/api/flights/route.ts");
  const widget = read("src/components/flights/AviasalesWhiteLabel.tsx");
  assert.match(page, /<AviasalesWhiteLabel isResultsView=\{isResultsView\} \/>/);
  assert.match(widget, /script\.onerror/);
  assert.match(widget, /script\.remove\(\)/);
  assert.match(widget, /id="tpwl-tickets"/);
  assert.doesNotMatch(page, /jet-tickets\.com/);
  assert.match(api, /X-Access-Token/);
  assert.doesNotMatch(api, /searchParams\.set\("token"/);
});

test("tour booking omits fake partner fallback and unsupported guarantees", () => {
  const page = read("src/app/tours/[slug]/page.tsx");
  assert.doesNotMatch(page, /partner-site\.com|Best price guarantee|No hidden charges/);
  assert.match(page, /rel="noopener noreferrer sponsored"/);
});
