import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {pausedEstatePath,estatePausedResponse} from "../src/lib/real-estate/intake-public-boundary.ts";
const file=path=>readFileSync(path,"utf8");

test("public copy, listing image intake, and old sales entry points stay unavailable",()=>{
 for (const path of [
  "/real-estate/registry","/real-estate/registry/compare","/real-estate/saved",
  "/real-estate/nri-shortlist","/real-estate/project-slug","/real-estate/project-slug/dossier",
  "/app/property/project-slug","/api/real-estate/registry-preview","/api/real-estate/dossier/project-slug",
  "/api/real-estate/locality/project-slug","/api/upload","/api/property/lead","/api/real-estate/enquiries",
  "/seo-sitemaps/properties/0.xml","/seo-sitemaps/property-images.xml",
 ]) assert.equal(pausedEstatePath(path),true,path);
 const response=estatePausedResponse();
 assert.equal(response.status,404);
 assert.equal(response.headers.get("cache-control"),"private, no-store");
 assert.equal(response.headers.get("x-robots-tag"),"noindex");
});

test("intake, status, private claims and aggregate tools retain their handlers",()=>{
 for (const path of [
  "/real-estate","/real-estate/post-property","/real-estate/profile","/real-estate/tools",
  "/real-estate/claim-project","/real-estate/market-intelligence","/real-estate/admin",
  "/api/property-claims","/api/property-claims/media","/api/real-estate/submissions",
  "/api/real-estate/submissions/bulk","/api/real-estate/intelligence","/api/real-estate/workspace",
  "/api/mobility/map","/travel","/sitemap-index.xml",
 ]) assert.equal(pausedEstatePath(path),false,path);
});

test("guard runs before Worker cache; voice and bulk remain linked from the intake page",()=>{
 const worker=file("scripts/cloudflare-worker.mjs");
 assert.ok(worker.indexOf("if(pausedEstatePath")<worker.indexOf("await readPublicEdgeCache"));
 assert.match(file("src/middleware.ts"),/pathname === "\/real-estate\/post-property"\) \? "\(self\)"/);
 const owner=file("src/app/real-estate/post-property/page.tsx");
 assert.match(owner,/<ListingIntakeAssistant /);
 assert.match(owner,/<BulkListingUpload /);
 assert.match(owner,/\/real-estate\/profile/);
 assert.doesNotMatch(owner,/fetch\("\/api\/upload"|accept="image\//);
 assert.match(file("src/app/api/real-estate/submissions/route.ts"),/media_urls\.length !== 0/);
 assert.match(file("src/app/api/real-estate/intelligence/route.ts"),/has\('slug'\).*404/);
});
