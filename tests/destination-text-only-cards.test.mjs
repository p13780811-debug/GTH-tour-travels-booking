import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const requireModule = createRequire(import.meta.url);
const cache = new Map();
function load(file) {
  const full = path.resolve(file);
  if (cache.has(full)) return cache.get(full).exports;
  const compiled = { exports: {} };
  cache.set(full, compiled);
  const dependencies = name => {
    if (name === "next/link") return { default: ({ href, className, children, "aria-label": label }) =>
      React.createElement("a", { href, className, "aria-label": label }, children) };
    if (name === "next/image") return { default: ({ src, alt }) => React.createElement("img", { src, alt }) };
    if (name.startsWith("@/") || name.startsWith(".")) {
      const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(full), name);
      const actual = [base, base + ".ts", base + ".tsx", base + ".json"].find(existsSync);
      assert.ok(actual, name);
      return actual.endsWith(".json") ? { default: JSON.parse(readFileSync(actual, "utf8")) } : load(actual);
    }
    return requireModule(name);
  };
  const js = ts.transpileModule(readFileSync(full, "utf8"), {
    fileName: full, compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  Function("module", "exports", "require", js)(compiled, compiled.exports, dependencies);
  return compiled.exports;
}

const record = { slug: "goa", title: "Goa", image: "", description: "Coastal destination in India.",
  resolvedVisual: null, location: "Destination directory", country: "India", region: "Asia" };
const photo = { ...record, slug: "mumbai", title: "Mumbai", resolvedVisual: "/images/locations/mumbai--1.webp" };

test("18 authentic results remain navigable when photos are exhausted, in grid and list", () => {
  const Results = load("src/components/destination/DestinationExplorerResults.tsx").default;
  const items = [photo, record, ...Array.from({ length: 16 }, (_, i) => ({
    ...record, slug: "directory-fixture-" + i, title: "Catalogue Fixture " + i,
  }))];
  for (const initialView of ["grid", "list"]) {
    const html = renderToStaticMarkup(React.createElement(Results, { items, initialView, page: 1 }));
    const articles = html.match(/<article\b[\s\S]*?<\/article>/g);
    assert.equal(articles.length, 18);
    assert.match(articles[0], /<img[^>]*src="\/images\/locations\/mumbai--1\.webp"/);
    assert.match(articles[0], /aspect-\[16\/9\]/);
    assert.match(articles[1], /href="\/destinations\/goa\?country=India"[^>]*>Goa/);
    assert.match(articles[1], /Save Goa to shortlist/);
    for (const article of articles.slice(1)) assert.doesNotMatch(article, /<img|aspect-\[16\/9\]|Photo unavailable/);
  }
});

test("shared destination rail and search component skips the photo slot when unavailable", () => {
  const Card = load("src/components/destination/DestinationCard.tsx").default;
  const text = renderToStaticMarkup(React.createElement(Card, { destination: record }));
  assert.match(text, /href="\/destinations\/goa\?country=India"/);
  assert.match(text, /Coastal destination in India/);
  assert.doesNotMatch(text, /<img|aspect-\[16\/9\]|Photo unavailable/);
  const pictured = renderToStaticMarkup(React.createElement(Card, { destination: photo }));
  assert.match(pictured, /<img[^>]*src="\/images\/locations\/mumbai--1\.webp"/);
});
