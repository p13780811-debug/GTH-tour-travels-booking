import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import ts from "typescript";
const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("standalone PWA has valid icons and a real Next.js route.ts handler",()=>{
 const manifest=read("src/app/manifest.ts");
 const handler=read("src/app/app-icon/[size]/route.ts");
 assert.match(manifest,/start_url: "\/app"/);
 assert.match(manifest,/display: "standalone"/);
 assert.match(manifest,/purpose: "maskable"/);
 assert.doesNotMatch(manifest,/purpose: "any maskable"/);
 assert.match(manifest,/sizes: "192x192"/);
 assert.match(manifest,/sizes: "512x512"/);
 assert.doesNotMatch(handler,/next\/og|@vercel\/og/);
 assert.match(handler,/export async function GET/);
 assert.match(handler,/180\|192\|512/);
});
test("pinned app icons preserve the original PNG bytes and response contract",async()=>{
 const source=read("src/app/app-icon/[size]/route.ts");
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 const {GET}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
 const fetchIcon=size=>GET(new Request("https://example.org/app-icon/"+size),{params:Promise.resolve({size})});
 const expected={
  180:"95bb68ab00baf6c8388af5b18dd502da0c86ebac5b29008ee6496fbf5dc86ff1",
  192:"38cca2baad2ed7a8b5368e9efbc890c7e04e0a200544cd4ca70cd483c51a221e",
  512:"14b5373f793b076211ada132e5d52da0ca97490c672910df146ccba6c81f9f13"
 };
 for(const [size,digest] of Object.entries(expected)){
  const response=await fetchIcon(size);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("content-type"),"image/png");
  assert.equal(response.headers.get("cache-control"),"public, max-age=86400");
  assert.equal(response.headers.get("x-content-type-options"),"nosniff");
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(createHash("sha256").update(bytes).digest("hex"),digest);
  assert.equal(bytes.readUInt32BE(16),Number(size));
  assert.equal(bytes.readUInt32BE(20),Number(size));
 }
 for(const size of ["0","181","0512","__proto__","../512","512.png"]){
  const response=await fetchIcon(size);
  assert.equal(response.status,404);
  assert.deepEqual(await response.json(),{error:"Unsupported icon size"});
 }
});
test("offline service worker caches no API pages or customer data",()=>{
 const sw=read("public/sw.js");
 assert.match(sw,/caches\.open\(CACHE\)/);
 assert.match(sw,/cache\.add\(OFFLINE\)/);
 assert.match(sw,/event\.request\.mode !== "navigate"/);
 assert.doesNotMatch(sw,/cache\.put|cache\.addAll|localStorage|indexedDB/);
 assert.doesNotMatch(sw,/\/api\/|\/admin\//);
});
test("the installed app routes all three pillars with real 64px touch targets",()=>{
 const nav=read("src/components/MobileNav.tsx")+read("src/app/globals.css");
 const hub=read("src/app/app/page.tsx")+read("src/components/mobile/MobileAppDashboard.tsx")+read("src/lib/mobile/app-dashboard.ts");
 for(const route of ["/app/flights","/app/hotels","/app/property","/app/tenders","/tickets"])
   assert.ok(nav.includes(route)&&hub.includes(route),route);
 assert.match(nav,/env\(safe-area-inset-bottom/);
 assert.match(nav,/min-h-\[64px\]/);
 assert.match(hub,/bg-\[var\(--bg\)\]/);
 assert.match(hub,/<AppInstall \/>/);
});
test("app home does not duplicate web chatbot/footer and retains Real Estate/flagship routing",()=>{
 const wrapper=read("src/components/LayoutWrapper.tsx");
 const navbar=read("src/components/Navbar.tsx");
 assert.match(wrapper,/isRealEstate \|\| isFlagship \|\| isAppHome \? 'pb-0'/);
 assert.match(wrapper,/!isRealEstate && !isFlagship && <MobileNav \/>/);
 assert.match(wrapper,/!isRealEstate && !isFlagship && !isAppHome/);
 assert.match(navbar,/pathname === "\/app"/);
 assert.match(navbar,/<EstateHeader \/>/);
});
test("day/night remain tied to central CSS, no second global theme",()=>{
 const root=read("src/app/layout.tsx");
 assert.match(root,/viewportFit: "cover"/);
 assert.match(root,/GTH_PUBLIC_LAUNCH_ENABLED/);
 const style=read("src/app/globals.css");
 assert.match(style,/\.gth-btn-gold/);
 const documentation=read("docs/gth-mobile-app-v1.md");
 assert.match(documentation,/Progressive Web App/);
 assert.match(documentation,/not a compiled or Play Store-signed Android APK/);
});
