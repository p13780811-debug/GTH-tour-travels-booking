import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/travel/rentumi-demo-handoff.ts", import.meta.url), "utf8");
const mod = {exports: {}};
vm.runInNewContext(ts.transpileModule(source, {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}
}).outputText, {module: mod, exports: mod.exports, URL, Date}, {timeout: 3000});
const {rentumiDemoHref} = mod.exports;

test("Gryfino exact demo URL", () => {
  assert.equal(rentumiDemoHref("lp655d4960", {checkin: "2027-01-15", checkout: "2027-01-18", adults: 2}),
    "https://gryfino.rentumi.pl/rezerwacje/?przyjazd=2027-01-15&wyjazd=2027-01-18&osoby=2&utm_source=gthproglobal&utm_medium=referral&gth_ref=GTH-DEMO-GRY-001");
});
test("Swinoujscie exact demo URL", () => {
  assert.equal(rentumiDemoHref("lp242d15", {checkin: "2027-01-20", checkout: "2027-01-22", adults: 2}),
    "https://swinoujscie.rentumi.pl/rezerwacja/?przyjazd=2027-01-20&wyjazd=2027-01-22&osoby=2&utm_source=gthproglobal&utm_medium=referral&gth_ref=GTH-DEMO-SWI-001");
});
test("only exact allowlisted IDs", () => {
  for (const id of ["lp12345", "LP655D4960", "lp655d4960/", "constructor", "__proto__", ""]) {
    assert.equal(rentumiDemoHref(id), null);
  }
});
test("no fabricated selections; invalid date pairs omitted", () => {
  for (const stay of [{}, {checkin:"2027-02-30",checkout:"2027-03-03"}, {checkin:"2027-01-18",checkout:"2027-01-15"}, {checkin:"2027-01-15",checkout:"2027-01-15"}, {checkin:"2027-01-15"}]) {
    const p = new URL(rentumiDemoHref("lp655d4960", stay)).searchParams;
    assert.equal(p.has("przyjazd"), false);
    assert.equal(p.has("wyjazd"), false);
    assert.equal(p.has("osoby"), false);
  }
});
test("guest count sums children and adults, clamps and rejects malformed values", () => {
  const guests = stay => new URL(rentumiDemoHref("lp242d15", stay)).searchParams.get("osoby");
  assert.equal(guests({adults:"2",children:3}), "5");
  assert.equal(guests({adults:18,children:7}), "20");
  for (const stay of [{adults:0},{adults:-1},{adults:1.5},{adults:"2&gth_ref=bad"},{adults:2,children:-1},{adults:2,children:null},{adults:Infinity}]) assert.equal(guests(stay), null);
});
test("no unapproved query fields, redirects or personal data are forwarded", () => {
  const url = new URL(rentumiDemoHref("lp655d4960", {adults:2, email:"private@example.test", redirect:"https://example.test", gth_ref:"override", utm_source:"override"}));
  assert.equal(url.origin, "https://gryfino.rentumi.pl");
  assert.deepEqual([...url.searchParams.keys()], ["osoby","utm_source","utm_medium","gth_ref"]);
  assert.equal(url.searchParams.get("gth_ref"), "GTH-DEMO-GRY-001");
  assert.equal(url.searchParams.get("utm_source"), "gthproglobal");
});
