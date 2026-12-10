import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import {loadConnectedGround} from "./helpers/connected-ground-loader.mjs";

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the frozen partner iframe is gone; native first-party form provides editable fields on mobile and desktop", () => {
  const form = source("src/components/travel/GTHTransportSearchWidget.tsx");
  assert.match(form, /<form method="GET" action="\/go\/transport\/search"/);
  assert.match(form, /type="text" name="from"/);
  assert.match(form, /type="text" name="to"/);
  assert.match(form, /type="date" name="date"/);
  assert.match(form, /<select className=\{field\} name="people"/);
  assert.match(form, /type="hidden" name="mode" value=\{activeMode\}/);
  assert.match(form, /type="submit"/);
  assert.match(form, /minLength=\{2\}/);
  assert.match(form, /maxLength=\{80\}/);
  assert.match(form, /sm:grid-cols-2 lg:grid-cols-4/);
  assert.match(form, /w-full min-w-0 max-w-full/);
  assert.match(form, /h-12 w-full min-w-0 max-w-full/);
  assert.match(form, /"gth-btn-gold/);
  assert.match(form, /name="mode"/);
  assert.match(form, /"ferry"/);
  assert.doesNotMatch(form, /<iframe|document\.createElement\("script"\)|ResizeObserver|dataset\.(width|height)|trainbusferry\.com|height: 680|height: 520|height: 440|pointer-events-none/);
  for (const mode of ["bus", "train", "ferry"]) {
    const page = source("src/app/" + mode + "/page.tsx");
    assert.match(page, new RegExp('<FlagshipTransportPage mode="' + mode + '"' + (mode === "train" ? " railOnly" : "") + "\\s*/>"));
    assert.doesNotMatch(page, /<TransportPlanner|TwelveGoSearchWidget|<iframe|cd.n0\.trainbusferry/i);
  }
});

test("route handoff is strict, official, mode-limited, and preserves itinerary without open redirect", () => {
  const route = source("src/app/go/transport/search/route.ts");
  assert.match(route, /"https:\/\/transport\.gthproglobal\.com"/);
  assert.doesNotMatch(route, /AFFILIATE_ID|https:\/\/12go\.asia/);
  assert.match(route, /"bus", "train", "ferry", "flight"/);
  assert.match(route, /mode = single\(params, "mode"\)/);
  assert.match(route, /locationSlug\(single\(params, "from"\)\)/);
  assert.match(route, /locationSlug\(single\(params, "to"\)\)/);
  assert.match(route, /validDeparture\(date\)/);
  assert.match(route, /!\/\^\[1-8\]\$\/.test\(people\)/);
  assert.match(route, /from === to/);
  assert.match(route, /const supplierMode = mode === "flight" \? "flights" : mode;/);
  assert.match(route, /new URL\("\/en\/" \+ supplierMode \+ "\/" \+ from \+ "\/" \+ to, PROVIDER_ORIGIN\)/);
  assert.match(route, /supplier\.searchParams\.set\("date", date\)/);
  assert.match(route, /supplier\.searchParams\.set\("people", people\)/);
  assert.doesNotMatch(route, /supplier\.searchParams\.set\("z"/);
  assert.match(route, /NextResponse\.redirect\(supplier, 303\)/);
  assert.match(route, /NextResponse\.redirect\(fallback, 303\)/);
  assert.match(route, /X-Robots-Tag/);
  assert.match(route, /no-store/);
  assert.doesNotMatch(route, /process\.env|NEXT_PUBLIC_|apiKey|service_role|Math\.random|params\.get\("url"\)|searchParams\.get\("redirect"\)/i);
});

test("Ferry is a first-class GTH PRO service on nav, footer, travel landing and sitemap", () => {
  const nav = source("src/components/travel/TravelSectionNav.tsx");
  const sidebar = source("src/components/travel/TravelServicePage.tsx");
  const home = source("src/app/travel/page.tsx");
  const footer = source("src/components/sections/EcosystemFooter.tsx");
  const sitemap = source("src/app/sitemap.ts");
  const ferry = source("src/app/ferry/page.tsx");
  assert.match(nav, /href:"\/ferry",label:"Ferries"/);
  assert.match(sidebar, /href: "\/ferry", Icon: Ship/);
  assert.match(home, /name: "Ferry Travel", href: "\/ferry"/);
  assert.match(footer, /"Ferries","\/ferry"/);
  assert.match(sitemap, /"\/train", "\/ferry", "\/transfers"/);
  assert.match(ferry, /Worldwide Ferry and Sea Routes/);
  assert.match(ferry, /FlagshipTransportPage mode="ferry"/);
  assert.doesNotMatch(ferry, /guaranteed availability|verified price|ticket issued/i);
});

test("Flights, Hotels and Transfers remain on their original providers and theme", () => {
  const flights = source("src/components/flights/AviasalesWhiteLabel.tsx");
  const hotel = source("src/lib/travel/hotel-whitelabel.ts");
  const transfers = source("src/app/transfers/page.tsx");
  const shell = source("src/components/travel/TravelServicePage.tsx");
  assert.match(flights, /wl_id=23459/);
  assert.match(hotel, /hotel\.gthproglobal\.com/);
  assert.doesNotMatch(transfers, /GTHTransportSearchWidget|12go\.asia/);
  assert.match(transfers, /TransferProviderWidgets/);
  assert.match(shell, /searchFirstLayout = false/);
  assert.match(shell, /!searchFirstLayout && <aside/);
});

test("preview deployment disabled for the staging-only branch", () => {
  const c = JSON.parse(source("vercel.json"));
  assert.equal(c.git.deploymentEnabled["fix/transport-interactive-search-ferry-20261105"], false);
});

test("booking gateway exposes static Next.js segment configuration", () => {
  const gateway = source("src/app/go/transport/route.ts");
  assert.match(gateway, /export const runtime = "nodejs"/);
  assert.match(gateway, /export const dynamic = "force-dynamic"/);
  assert.match(gateway, /export \{ GET \} from "\.\.\/12go\/route"/);
});


test("12Go transport integration remains separate from the native standalone Flights search",()=>{
  const page = source("src/app/flights/page.tsx");
  const widget = source("src/components/travel/GTHTransportSearchWidget.tsx");
  const route = source("src/app/go/transport/search/route.ts");
  const hotels = source("src/lib/travel/hotel-whitelabel.ts");
  const transfers = source("src/app/transfers/page.tsx");
  assert.match(widget, /"use client"/);
  for (const mode of ['bus','train','ferry','flight']) assert.match(widget,new RegExp('mode: "'+mode+'" as const'));
  assert.match(widget, /grid-cols-4 gap-1/);
  assert.match(widget, /onClick=\{\(\) => setActiveMode\(item\)\}/);
  assert.match(widget, /aria-pressed=\{activeMode === item\}/);
  assert.match(widget, /name="mode" value=\{activeMode\}/);
  assert.match(widget, /<form method="GET" action="\/go\/transport\/search"/);
  assert.doesNotMatch(widget, /href: "\/flights|<iframe/);
  assert.match(route, /"bus", "train", "ferry", "flight"/);
  assert.match(route, /mode === "flight" \? "flights" : mode/);
  assert.doesNotMatch(route, /supplier\.searchParams\.set\("z"/);
  assert.match(page, /<AviasalesWhiteLabel isResultsView=\{isResultsView\} \/>/);
  assert.match(page, /<FlightPartnerComparison query=\{query\} surface="web" \/>/);
  assert.doesNotMatch(page, /GTHTransportSearchWidget|engine=alternative/);
  assert.match(widget, /flightOnly = false/);
  assert.doesNotMatch(page, /12go\.asia/);
  assert.match(hotels, /hotel\.gthproglobal\.com/);
  assert.doesNotMatch(transfers, /GTHTransportSearchWidget|12go\.asia/);
});

test("one 12Go form handoff preserves all four modes and blocks injected/duplicate parameters",async()=>{
  const load=(path,imports={})=>{const mod={exports:{}};vm.runInNewContext(ts.transpileModule(source(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,URLSearchParams,require:name=>{if(Object.hasOwn(imports,name))return imports[name];throw Error("Unexpected dependency "+name);}});return mod.exports;};
  const stations=load("src/lib/travel/rail-stations.ts");
  const rail=load("src/lib/travel/rail-booking-choices.ts",{"./rail-stations":stations});
  const mod={exports:{}};
  const content=ts.transpileModule(source("src/app/go/transport/search/route.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(content,{module:mod,exports:mod.exports,Date,URL,URLSearchParams,Response,require:name=>{
    if(name==="next/server")return {NextResponse:{redirect:(target,status)=>new Response(null,{status,headers:{location:String(target)}})}};
    if(name==="@/lib/travel/rail-booking-choices")return rail;
    if(name==="@/lib/travel/connected-transport-search")return loadConnectedGround();
    throw Error("Unexpected dependency "+name);
  }},{timeout:2000});
  const tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10);
  for(const [mode,path,from,to,slug] of [["bus","bus","Mumbai","Pune","mumbai/pune"],["train","train","Tokyo","Kyoto","tokyo/kyoto"],["ferry","ferry","Phuket","Koh Phi Phi","phuket/koh-phi-phi"],["flight","flights","Bangkok","Chiang Mai","bangkok/chiang-mai"]]){
    const url="https://www.gthproglobal.com/go/transport/search?"+new URLSearchParams({mode,from,to,date:tomorrow,people:"2"});
    const response=await mod.exports.GET({nextUrl:new URL(url),url});
    assert.equal(response.status,303);
    const next=new URL(response.headers.get("location"));
    assert.equal(next.protocol,"https:");
    assert.equal(next.host,"transport.gthproglobal.com");
    assert.equal(next.username,"");
    assert.equal(next.password,"");
    assert.equal(next.pathname,"/en/"+path+"/"+slug);
    assert.equal(next.searchParams.get("date"),tomorrow);
    assert.equal(next.searchParams.get("people"),"2");
    assert.equal(next.searchParams.has("z"),false);
  }
  for(const [from,to] of [["Bangkok","Chiang Mai"],["Mumbai","Pune"]]){
    const url="https://www.gthproglobal.com/go/transport/search?"+new URLSearchParams({mode:"ferry",from,to,date:tomorrow,people:"2"});
    const response=await mod.exports.GET({nextUrl:new URL(url),url});const next=new URL(response.headers.get("location"));
    assert.equal(next.hostname,"www.gthproglobal.com");assert.equal(next.searchParams.get("search"),"unsupported");
  }
  const local="https://www.gthproglobal.com/go/transport/search?"+new URLSearchParams({mode:"ferry",from:"Mazgaon",to:"Alibaug",date:tomorrow,people:"2"});
  const ferry=await mod.exports.GET({nextUrl:new URL(local),url:local});assert.equal(new URL(ferry.headers.get("location")).hostname,"www.m2mferries.com");
  for(const extra of ["&mode=bus","&to=https%3A%2F%2Fevil.example","&people=999"]){
    const url="https://www.gthproglobal.com/go/transport/search?"+new URLSearchParams({mode:"flight",from:"Bangkok",to:"Chiang Mai",date:tomorrow,people:"2"})+extra;
    const response=await mod.exports.GET({nextUrl:new URL(url),url});
    assert.equal(response.status,303);
    assert.equal(new URL(response.headers.get("location")).pathname,extra.startsWith("&mode=")?"/travel":"/flights");
    assert.equal(new URL(response.headers.get("location")).searchParams.get("search"),"invalid");
  }
});

test("12Go tabs follow central day/night color tokens and keep rectangular mobile shape",()=>{
  const widget=source("src/components/travel/GTHTransportSearchWidget.tsx");
  const css=source("src/app/globals.css");
  assert.match(css, /--btn-text:\s*#ffffff/); // Global day mode
  assert.match(css, /html\.dark\s*\{[\s\S]*?--btn-text:\s*#000000/); // Global night mode
  assert.match(css, /nav span,\s*nav a\s*\{\s*color:\s*var\(--text\)/);
  assert.match(widget, /grid-cols-4 gap-1/);
  assert.match(widget, /bookingTabStyle\(activeMode===item\)/);
  assert.match(widget, /bg-\[var\(--card\)\]/);
  assert.doesNotMatch(widget, /<span>\{label\}<\/span>|min-w-0 flex-col items-center/);
  // Mutually exclusive flight and ground forms have one primary CTA each.
  assert.equal((widget.match(/gth-btn-gold/g)||[]).length,2);
  assert.match(widget,/activeMode==="flight"\?<form method="GET" action="\/go\/marketplace"/);
  assert.match(widget, /<button type="submit"[\s\S]*?className="gth-btn-gold/);
  assert.doesNotMatch(widget, /style=\{|bg-\[#|text-\[#|\.module\.css/);
});

test("flight pages offer the native Aviasales experience and the separate Trip.com search only",()=>{
 for(const [path,surface] of [["src/app/flights/page.tsx","web"],["src/app/app/flights/page.tsx","app"]]){
  const page=source(path);
  assert.equal((page.match(/<FlightPartnerComparison\b/g)||[]).length,1);
  assert.equal((page.match(/<AviasalesWhiteLabel\b/g)||[]).length,1);
  assert.ok(page.includes('surface="'+surface+'"'));
  assert.match(page,/view\.showForm\?<FlightPartnerComparison[^]+:<AviasalesWhiteLabel/);
  assert.doesNotMatch(page,/GTHTransportSearchWidget|FlightJourneyServices|FlightServiceShortcuts/);
 }
 const tabs=source("src/components/flights/FlightSupplierTabs.tsx");
 assert.match(tabs,/>Compare Fares(?: ↗)?<\/a>/);
 assert.match(tabs,/>Search Flights<\/a>/);
 assert.doesNotMatch(tabs,/12Go|Nuitée|twelveGo|nuitee/);
 const form=source("src/components/flights/FlightPartnerComparison.tsx");
 assert.equal((form.match(/<form\b/g)||[]).length,1);
 for(const field of ["origin","destination","departDate","returnDate","people"])assert.ok(form.includes('name="'+field+'"'));
 assert.match(form,/tripFlightSearchHref/);
 assert.match(form,/!context\.returnDate/);
});
