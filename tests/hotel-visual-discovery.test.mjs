import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url));
const rail = read("src/components/hotel/HotelDiscoveryShowcase.tsx").toString();

test("Six distinct local destination photographs with separate save and booking controls", () => {
  const photos = [...rail.matchAll(/image: "(\/images\/cities\/[^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(photos).size, 6);
  for (const photo of photos) assert.equal(read("public" + photo).readUInt16BE(), 0xffd8);
  assert.match(rail, /destinationHotelHref\(place.city\)[\s\S]*?<\/Link>\s*<button[^>]+aria-label=\{"Save "/);
  assert.doesNotMatch(rail, /localStorage|sessionStorage|\bfetch\(/);
});

test("Hotel glass uses central theme tokens and respects reduced motion", () => {
  const css = read("src/app/hotels/HotelsLanding.module.css").toString();
  assert.match(css, /color-mix\(in srgb, var\(--bg\)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
});
