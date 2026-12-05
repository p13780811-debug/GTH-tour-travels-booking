import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const folder = new URL("../src/app/destinations/", import.meta.url);
const source = await readFile(new URL("directory-window.ts", folder), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { destinationDirectoryPageSize: size, loadDirectoryWindow } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
);
const rows = Array.from({ length: size + 1 }, (_, i) => ({ id: i + 1 }));

test("first-page catalogue results do not depend on a blocked exact count", async () => {
  const calls = [];
  const actual = await loadDirectoryWindow(1, async page => {
    calls.push(page);
    return rows;
  }, () => assert.fail("the main path must not invoke exact count"));
  assert.deepEqual(actual, { rows: rows.slice(0, size), total: null, page: 1, hasNext: true });
  assert.deepEqual(calls, [1]);
});

test("a real empty first page and an exactly full final page report honest totals", async () => {
  const unavailable = () => assert.fail("exact count is unnecessary");
  assert.deepEqual(await loadDirectoryWindow(1, async () => [], unavailable),
    { rows: [], page: 1, total: 0, hasNext: false });
  assert.deepEqual(await loadDirectoryWindow(2, async () => rows.slice(0, size), unavailable),
    { rows: rows.slice(0, size), page: 2, total: size * 2, hasNext: false });
});

test("out-of-range deep link clamps once to a genuinely observed last page", async () => {
  const calls = [];
  const actual = await loadDirectoryWindow(99, async page => {
    calls.push(page);
    return page === 3 ? [rows[0]] : [];
  }, async () => size * 2 + 1);
  assert.deepEqual(calls, [99, 3]);
  assert.deepEqual(actual, { rows: [rows[0]], total: size * 2 + 1, page: 3, hasNext: false });
});

test("count outage cannot discard valid rows on any page", async () => {
  const countOutage = async () => { throw new Error("exact count unavailable"); };
  const actual = await loadDirectoryWindow(2, async () => rows, countOutage);
  assert.equal(actual.rows.length, size);
  assert.equal(actual.hasNext, true);
});

test("failed page read is not reclassified as an empty catalogue result", async () => {
  await assert.rejects(loadDirectoryWindow(1, async () => { throw new Error("provider timed out"); },
    () => assert.fail("failed row query must not start a count")), /provider timed out/);
});

test("route keeps the same exact scope and stable order, exposes catalogue versus editorial", async () => {
  const page = await readFile(new URL("page.tsx", folder), "utf8");
  assert.match(page, /directoryQuery\(country, region\)/);
  assert.match(page, /\.is\("is_active", true\)/);
  assert.match(page, /query\.eq\("country", country\)/);
  assert.match(page, /\.order\("name"\)\.order\("slug"\)\.order\("id"\)\s*\.range\(first, first \+ perPage\)/);
  assert.match(page, /loadDirectoryWindow\(\s*requestedPage,\s*async page =>/);
  assert.match(page, /readRegionalDirectory\(store,key,\(\)=>freshDirectoryPage\(page,country,regionScope,sort\)\)/);
  assert.match(page, /\(\) => countDirectory\(country, regionScope\)/);
  assert.match(page, /id="discover" data-catalog-state=\{fallback \? "editorial" : snapshotAt \? "snapshot" : "catalog"\}/);
  assert.match(page, /Live catalogue refresh temporarily unavailable/);
  assert.match(page, /fallback && <p role="status"[^>]*>The worldwide directory is temporarily unavailable\. Showing editorial guides\./);
});
