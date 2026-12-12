// Read-only inventory by default; never print URL query values or secrets.
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import ts from "typescript";
import {createHash} from "node:crypto";
const flags=new Set(process.argv.slice(2));
if([...flags].some(x=>!["--fix","--strict"].includes(x)))throw Error("Unknown option");
const names=execFileSync("git",["ls-files","-z"],{encoding:"utf8",maxBuffer:32*1024*1024}).split("\0").filter(Boolean).sort();
const report={version:2,tracked:names.length,classified:0,readFailures:0,files:[],findings:[],fixes:[]};
const baseline=JSON.parse(readFileSync("link-sentinel-baseline.json","utf8"));
const nonRuntime=path=>path===".env.example"||path.startsWith("docs/")||path.startsWith("tests/")||/^scripts\/(?:qa-|cloudflare-transport-qa\.py$|link-sentinel-browser\.mjs$|hotels\/BOOKING-LINKS\.md$)/.test(path);
if(baseline.version!==1||!Array.isArray(baseline.entries)||baseline.entries.some(e=>!nonRuntime(e.path)||! /^[a-f0-9]{40}$/.test(e.blob)||typeof e.reason!=="string")||new Set(baseline.entries.map(e=>e.path)).size!==baseline.entries.length)throw Error("Invalid or runtime Sentinel baseline");
const approved=new Map(baseline.entries.map(e=>[e.path,e.blob]));
// PRs may delete entries only after bootstrap. Pin the initial entries to the
// immutable source snapshot as well; no current-tree auto-approval is allowed.
if(process.env.GITHUB_EVENT_NAME==="pull_request"){
 const base=process.env.GITHUB_BASE_REF;
 if(base!=="main")throw Error("Unexpected Sentinel base branch");
 let old=null;try{old=JSON.parse(execFileSync("git",["show","origin/main:link-sentinel-baseline.json"],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}));}catch{}
 if(old){const oldEntries=new Map(old.entries.map(e=>[e.path,e.blob]));if(baseline.entries.some(e=>oldEntries.get(e.path)!==e.blob))throw Error("Sentinel baseline growth is forbidden");}
 else{
  if(baseline.sourceCommit!=="eec8fbd3c434e11d56f2d2a4e36511d503b59d42")throw Error("Unexpected bootstrap snapshot");
  for(const e of baseline.entries)if(execFileSync("git",["rev-parse",baseline.sourceCommit+":"+e.path],{encoding:"utf8"}).trim()!==e.blob)throw Error("Baseline entry differs from immutable source: "+e.path);
 }
}
const actualBlobs=new Map();
const roleCounts=new Map();
let currentSourceLines=[];
let currentLiteralRoles=new Map();
function reviewedRole(file,line,kind,role,needle,max=1){
 if(!currentSourceLines[line-1]?.includes(needle))return false;
 const key=file+":"+kind+":"+role;
 const seen=roleCounts.get(key)??0;roleCounts.set(key,seen+1);return seen<max;
}
const registrySource=readFileSync("src/lib/router/providerRegistry.ts","utf8");
const registryHosts=new Set([...registrySource.matchAll(/allowedHosts:\s*\[([^\]]*)\]/g)].flatMap(m=>[...m[1].matchAll(/"([a-z0-9.-]+)"/gi)].map(v=>v[1].toLowerCase())));
const providerDomain=/(?:^|\.)(?:trip\.com|aviasales\.com|12go\.asia|bookaway\.com|klook\.com|getyourguide\.com|hopegoo\.com|tiqets\.com|wegotrip\.com|kkday\.com|gocity\.com|kiwitaxi\.com|intui\.travel|welcomepickups\.com|gettransfer\.com|qeeq\.com|localrent\.com|tp\.media|tpo\.lv|jdoqocy\.com|booking\.com|viator\.com|expedia\.com)$/i;
const bookingHost={test:host=>registryHosts.has(host.toLowerCase())||providerDomain.test(host)||host==="hotel.gthproglobal.com"||host==="transport.gthproglobal.com"};

// Recognize actual AST-bound factory calls, not an arbitrary path-wide
// allowlist or a matching comment. The registry contains only previously
// approved context-free programme destinations.
const factoryPath="src/lib/router/deepLinkFactory.ts";
function registryUrls(source){
 const ast=ts.createSourceFile(factoryPath,source,ts.ScriptTarget.Latest,true);
 const values=new Set();
 function visit(n){
  if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==="APPROVED_DISCOVERY_URLS"){
   let init=n.initializer;
   if(init&&ts.isAsExpression(init))init=init.expression;
   if(!init||!ts.isArrayLiteralExpression(init)||init.elements.some(v=>!ts.isStringLiteral(v)))throw Error("Invalid discovery contract registry");
   for(const item of init.elements)values.add(item.text);
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);return values;
}
let discoveryUrls=new Set();
try{discoveryUrls=registryUrls(readFileSync(factoryPath,"utf8"));}catch(error){if(error.code!=="ENOENT")throw error;}
if(process.env.GITHUB_EVENT_NAME==="pull_request"){
 let original="";
 try{original=execFileSync("git",["show","origin/main:"+factoryPath],{encoding:"utf8",stdio:["ignore","pipe","ignore"]});}catch{}
 let permitted=registryUrls(original);
 if(!permitted.size)permitted=registryUrls(execFileSync("git",["show","cc29aa31f588950eca0c336790200d7ce878c53f:"+factoryPath],{encoding:"utf8"}));
 if([...discoveryUrls].some(u=>!permitted.has(u)))throw Error("Discovery registry expansion requires explicit policy review");
}
function exactProduct(u){
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return false;
 if(u.hostname==="www.klook.com")return !u.search&&/^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?activity\/[1-9]\d*-[a-z0-9-]+\/?$/.test(u.pathname);
 if(u.hostname!=="www.getyourguide.com"||!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?[a-z0-9-]+-l[1-9]\d*\/[a-z0-9-]+-t[1-9]\d*\/?$/.test(u.pathname))return false;
 return !u.search||(u.pathname==="/kolkata-l275/kolkata-hooghly-river-sunset-cruise-with-snacks-drinks-t1250175/"&&u.searchParams.size===3&&u.searchParams.getAll("partner_id").length===1&&u.searchParams.getAll("utm_medium").length===1&&u.searchParams.getAll("cmp").length===1&&u.searchParams.get("partner_id")==="DF3NBKA"&&u.searchParams.get("utm_medium")==="online_publisher"&&u.searchParams.get("cmp")==="gthpro_cruises_kolkata");
}
function collectLiteralRoles(file,ast){
 const roles=new Map(),imported=new Set();
 for(const n of ast.statements){
  if(!ts.isImportDeclaration(n)||!ts.isStringLiteral(n.moduleSpecifier)||!["../router/deepLinkFactory","@/lib/router/deepLinkFactory"].includes(n.moduleSpecifier.text))continue;
  const bindings=n.importClause?.namedBindings;
  if(bindings&&ts.isNamedImports(bindings))for(const el of bindings.elements)if(!el.propertyName)imported.add(el.name.text);
 }
 if(file===factoryPath){imported.add("approvedDiscoveryHref");imported.add("reviewedExperienceProductHref");}
 const setRole=(n,role)=>roles.set(n.getStart(ast)+1,role);
 function visit(n){
  if(ts.isStringLiteral(n)&&/^https:\/\//.test(n.text)){
   const p=n.parent,u=URL.parse(n.text);
   if(u&&ts.isCallExpression(p)&&p.arguments.length===1&&p.arguments[0]===n&&ts.isIdentifier(p.expression)&&imported.has(p.expression.text)){
    if(p.expression.text==="approvedDiscoveryHref"&&discoveryUrls.has(n.text))setRole(n,"verified-discovery-factory");
    if(p.expression.text==="reviewedExperienceProductHref"&&exactProduct(u))setRole(n,"verified-product-factory");
   }

   // Offline deals response and expected banner prefix only. Reject any
   // change to the literal, its role or the required tracking parameters.
   if(file==="tests/travelpayouts-deals-feed.test.mjs"&&u&&u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.href===n.text){
    if(u.hostname==="tpo.lv"&&u.pathname==="/abc123"&&ts.isPropertyAssignment(p)&&p.name.getText(ast)==="partner_url"&&p.initializer===n&&
       ts.isObjectLiteralExpression(p.parent)&&p.parent.getText(ast)==='{url:x.url,code:"success",partner_url:"'+n.text+'"}')
     setRole(n,"verified-offline-deals-response");
    if(u.hostname==="www.trip.com"&&u.pathname==="/partners/ad/"&&ts.isBinaryExpression(p)&&p.left===n&&
       ts.isCallExpression(p.parent.parent)&&p.parent.parent.getText(ast)==='assert.equal(w.src,"'+n.text+'"+w.id+"?Allianceid=11527727&SID=337245420&trip_sub1=")')
     setRole(n,"verified-offline-banner-assertion");
   }

   // Reviewed non-navigation fixture assertions for PR320. These two files
   // changed UI expectations; their historic supplier URL checks remain exact.
   // Restrict by AST role, exact argument/host/path, and clean HTTPS identity.
   // No baseline growth, runtime exemption, or generic test-path exemption.
   if(u&&u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash){
    if(file==="scripts/qa-connected-travel.mjs"&&ts.isCallExpression(p)&&p.expression.getText(ast)==="assert.equal"&&p.arguments.length===2&&p.arguments[1]===n&&u.pathname==="/"){
     const expectedOrigins={
      "world.origin":"www.aviasales.com",
      'await page.getByRole("link",{name:"Continue booking",exact:true}).getAttribute("href")':"hotel.gthproglobal.com",
      "tripAlternative.origin":"www.trip.com",
      "oneWayTarget.origin":"www.aviasales.com",
      "fallbackAfterSwap.origin":"www.aviasales.com",
      "outbound.origin":"www.aviasales.com",
      "twelveGoTarget.origin":"transport.gthproglobal.com",
      "alternate.origin":"www.aviasales.com",
      "supplier.origin":"www.aviasales.com",
     };
     const key=p.arguments[0].getText(ast);
     if(Object.hasOwn(expectedOrigins,key)&&u.hostname===expectedOrigins[key])setRole(n,"verified-qa-origin-assertion");
    }
    if(file==="tests/flight-whitelabel-release.test.mjs"&&ts.isArrayLiteralExpression(p)&&ts.isForOfStatement(p.parent)&&p.parent.expression===p&&p.parent.initializer.getText(ast)==="const affiliate"){
     const expected={
      "aviasales.tpo.lv":"/hqP8zh9u","airhelp.tpo.lv":"/W9baN8JY",
      "compensair.tpo.lv":"/s1kibgeh",
      "yesim.tpo.lv":"/yZBVdtqT","tpo.lv":"/GFuzmgYk",
      "gettransfer.tpo.lv":"/jpv6nsqO","radicalstorage.tpo.lv":"/iDuI1UD0",
      "klook.tpo.lv":"/IKb6eSUe","wegotrip.tpo.lv":"/ZQjE9yR2",
      "gocity.tpo.lv":"/NdfDWRGS","kkday.tpo.lv":"/ytfvDLam",
     };
     if(Object.hasOwn(expected,u.hostname)&&expected[u.hostname]===u.pathname&&p.parent.statement.getText(ast).includes("assert.ok(programs.includes(affiliate), affiliate)"))setRole(n,"verified-qa-publisher-contract");
    }
   }
   // Offline region routing fixtures: exact AST positions and literal values.
   // No generic test-path or live navigation exemption.
   if(file==="tests/region-partner-routing.test.mjs"&&u){
    const fixtureSignatures={
     welcome:["tpo.lv","/GFuzmgYk",""],
     "12go":["transport.gthproglobal.com","/train/tokyo/kyoto",""],
     bookaway:["www.bookaway.com","/bus/reviewed","?offer_id=34&aff_id=123"],
     getyourguide:["www.getyourguide.com","/s/","?partner_id=fixture&cmp=city"],
     trip:["www.trip.com","/hotels/","?Allianceid=123&SID=456&trip_sub1=&trip_sub3=fixture"]
    };
    const signature=(spec)=>spec&&u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&u.hostname===spec[0]&&u.pathname===spec[1]&&u.search===spec[2];
    if(ts.isPropertyAssignment(p)&&p.initializer===n&&ts.isObjectLiteralExpression(p.parent)&&ts.isVariableDeclaration(p.parent.parent)&&p.parent.parent.name.getText(ast)==="hrefs"){
     const key=ts.isStringLiteral(p.name)?p.name.text:p.name.getText(ast);
     if(Object.hasOwn(fixtureSignatures,key)&&signature(fixtureSignatures[key]))setRole(n,"verified-offline-region-fixture");
    }
    const isNuitee=signature(["hotel.gthproglobal.com","/hotels/lp12345","?currency=USD"]);
    const isTripGeneric=signature(["www.trip.com","/hotels/",""]);
    const isGygInvalid=signature(["getyourguide.tpo.lv","/fixture",""]);
    if(ts.isCallExpression(p)&&p.expression.getText(ast)==="preserve"&&p.arguments.length===2&&p.arguments[1]===n&&ts.isStringLiteral(p.arguments[0])&&ts.isCallExpression(p.parent)&&p.parent.expression.getText(ast)==="assert.equal"&&p.parent.arguments[0]===p){
     const key=p.arguments[0].text;
     if((key==="nuitee"&&isNuitee)||(key==="trip"&&isTripGeneric)||(key==="getyourguide"&&isGygInvalid))setRole(n,"verified-offline-region-assertion");
    }
    if(isNuitee&&ts.isCallExpression(p)&&p.expression.getText(ast)==="assert.equal"&&p.arguments[1]===n&&ts.isCallExpression(p.arguments[0])&&p.arguments[0].expression.getText(ast)==="preserve"&&p.arguments[0].arguments[1]?.getText(ast)===n.getText(ast))setRole(n,"verified-offline-region-assertion");
   }
   // Owner-supplied public program URLs, only the exact registry initializer.
   if(file==="src/lib/travel/region-partner-routing.ts"&&u&&ts.isCallExpression(p)&&p.expression.getText(ast)==="program"&&p.arguments.length===5&&p.arguments[4]===n&&ts.isPropertyAssignment(p.parent)&&p.parent.initializer===p&&p.arguments[1].getText(ast)==='"owner-supplied"'&&u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&!u.search){
    const key=p.parent.name.getText(ast);
    if((key==="airalo"&&u.hostname==="airalo.tpo.lv"&&u.pathname==="/WVsRyntc")||(key==="autoeurope"&&u.hostname==="autoeurope.tpo.lv"&&u.pathname==="/2hEC8e6X"))setRole(n,"approved-owner-program-contract");
   }
   if(file===factoryPath&&ts.isArrayLiteralExpression(p)&&discoveryUrls.has(n.text)){
    const container=ts.isAsExpression(p.parent)?p.parent.parent:p.parent;
    if(ts.isVariableDeclaration(container)&&container.name.getText(ast)==="APPROVED_DISCOVERY_URLS")setRole(n,"approved-discovery-contract");
   }
   if(file==="src/lib/travel/worldwide-ticket-sources.ts"&&ts.isPropertyAssignment(p)&&p.name.getText(ast)==='"url"'&&ts.isObjectLiteralExpression(p.parent)){
    const prop=name=>p.parent.properties.find(q=>ts.isPropertyAssignment(q)&&q.name.getText(ast)==='"'+name+'"'&&ts.isStringLiteral(q.initializer))?.initializer.text;
    const expected={tiqets:"www.tiqets.com",klook:"www.klook.com",getyourguide:"www.getyourguide.com"};
    if(u&&Object.hasOwn(expected,prop("id"))&&u.hostname===expected[prop("id")]&&u.pathname==="/"&&!u.search&&!u.hash&&!u.username&&!u.password&&!u.port&&prop("kind")==="discovery-platform"&&prop("region")==="Worldwide")setRole(n,"verified-editorial-directory");
   }
   if(file==="src/lib/travel/trip-direct-affiliate.ts"&&ts.isPropertyAssignment(p)&&ts.isObjectLiteralExpression(p.parent)&&ts.isVariableDeclaration(p.parent.parent?.parent)){
    const name=p.name.getText(ast),paths={home:"/",hotels:"/hotels/",flights:"/flights/",trains:"/trains/",experiences:"/things-to-do/"};
    if(p.parent.parent.parent.name.getText(ast)==="links"&&Object.hasOwn(paths,name)&&u?.hostname==="www.trip.com"&&u.pathname===paths[name]&&!u.search&&!u.hash&&!u.username&&!u.password&&!u.port)setRole(n,"verified-trip-discovery-contract");
   }
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);return roles;
}

function finding(file,line,kind,classification,host){report.findings.push({file,line,kind,classification,...(host?{host}:{})});}
function examine(file,line,kind,raw,offset=-1){
 if(typeof raw!=="string"){finding(file,line,kind,"dynamic-review");return;}
 if(/^(?:javascript|data):/i.test(raw.trim())){finding(file,line,kind,"unsafe-scheme");return;}
 let u;try{u=new URL(raw.startsWith("//")?"https:"+raw:raw);}catch{if(/^(?:javascript|data):/i.test(raw))finding(file,line,kind,"unsafe-scheme");else if(raw.startsWith("/"))finding(file,line,kind,"internal-route");return;}
 if(!/^https?:$/.test(u.protocol))return;
 const host=u.username||u.password?undefined:u.hostname;
 const generic=/^\/(?:hotels|flights|trains|things-to-do)?\/?$/.test(u.pathname)&&!["placeId","hotelId","dcity","acity","q","query"].some(k=>u.searchParams.has(k));
 const booking=bookingHost.test(u.hostname);
 const boundRole=kind==="url-literal"?currentLiteralRoles.get(offset):undefined;
 if(boundRole){finding(file,line,kind,boundRole,host);return;}
 // Exact, purpose-specific non-navigation contracts. Never match a provider
 // host alone, or a generic href used outside the informational page.
 const cleanUrl=u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash;
 const serviceEndpoint=cleanUrl&&kind==="url-literal"&&u.hostname==="app.wegotrip.com"&&u.pathname==="/api/v2"&&["scripts/tours/catalog_engine.py","scripts/tours/india_first_sync.py","src/lib/tours/supplier-products.ts"].includes(file)&&reviewedRole(file,line,kind,"supplier-api",file.endsWith(".py")?"API = ":"export const WEGOTRIP_API=");
 const documentation=cleanUrl&&kind==="url-literal"&&file==="src/lib/router/providerRegistry.ts"&&u.hostname==="www.trip.com"&&u.pathname==="/partners/help/faq/tools"&&reviewedRole(file,line,kind,"official-doc","contract:");
 const widgetScript=cleanUrl&&file==="src/app/cruises/layout.tsx"&&(kind==="url-literal"||kind==="src")&&u.hostname==="widget.getyourguide.com"&&u.pathname==="/dist/pa.umd.production.min.js"&&reviewedRole(file,line,kind,"supplier-sdk","<script async defer src=");
 if(serviceEndpoint||documentation||widgetScript){finding(file,line,kind,"verified-non-booking",host);return;}
 const originRules=[
  ["src/app/go/transport/search/route.ts","transport.gthproglobal.com","const PROVIDER_ORIGIN = ","transport-base"],
  ["src/app/go/transport/bookaway/route.ts","www.bookaway.com","const target=new URL(reviewed.path,","reviewed-bookaway-route-base"],
  ["src/lib/router/deepLinkFactory.ts","transport.gthproglobal.com","const target=new URL(path,","transport-base"],
  ["src/lib/router/deepLinkFactory.ts","12go.asia","fallback=new URL(path,","12go-base"],
  ["src/lib/travel/connected-transport-search.ts","12go.asia","new URL(v.source).origin===","reviewed-catalog-origin-check"],
  ["src/lib/router/deepLinkFactory.ts","transport.gthproglobal.com",'const response=await fetcher(',"transport-health-probe"],
  ["src/lib/router/flagshipGroundAdapter.ts","www.klook.com","new URL(pass.path,","rail-pass-base"],
  ["src/lib/router/flagshipGroundAdapter.ts","transport.gthproglobal.com","const primary = new URL(path,","transport-base"],
  ["src/lib/router/flagshipGroundAdapter.ts","12go.asia","const direct = new URL(path,","12go-base"],
  ["src/lib/travel/hotel-whitelabel.ts","hotel.gthproglobal.com","export const HOTEL_BOOKING_ORIGIN = ","hotel-base"],
  ["src/lib/travel/marketplace-hotel-handoff.ts","hotel.gthproglobal.com","if(url.origin!==","hotel-origin-check"],
  ["src/lib/flights/fare-search.ts","www.aviasales.com","new URL(link,","flight-base"],
  ["src/lib/flights/fare-search.ts","www.aviasales.com","url.origin ===","flight-origin-check"],
  ["src/lib/tours/destination-partner-catalog.ts","www.klook.com","url.origin ===","product-origin-check"],
  ["src/lib/tours/destination-partner-catalog.ts","www.getyourguide.com","url.origin !==","guide-product-origin-check"],
  ["src/lib/travel/partner-search.ts","www.klook.com","destination.origin !==","klook-origin-check"],
  ["src/lib/travel/stadium-affiliates.ts","www.getyourguide.com","destination.origin !==","stadium-origin-check"],
  ["src/components/travel/IndianWaters.tsx","www.getyourguide.com","sourceUrl.startsWith(","provider-identity"],
  ["src/components/travel/IndianWaters.tsx","www.getyourguide.com","sourceUrl?.startsWith(","provider-identity-check"],
 ];
 if(cleanUrl&&kind==="url-literal"&&u.pathname==="/"&&originRules.some(([path,hostName,needle,role])=>file===path&&u.hostname===hostName&&reviewedRole(file,line,kind,role,needle))){
  finding(file,line,kind,"verified-adapter-origin",host);return;
 }

 // Existing checked adapters construct exact product/search paths after
 // validating inputs. Match their specific constructor/return roles.
 const adapterRules=[
  [factoryPath,"www.aviasales.com","/search/","return ","flight-result-builder"],
  [factoryPath,"wegotrip.com","/","return ","supplier-id-builder"],
  ["src/components/travel/IndianWaters.tsx","tp.media","/r","const link=new URL(","tracked-product-builder"],
  ["src/lib/tours/destination-partner-catalog.ts","www.getyourguide.com","/s/","const guide = new URL(","destination-guide-builder"],
  ["src/lib/tours/destination-partner-catalog.ts","www.klook.com","/en-IN/destination/","trackKlookDestination(new URL(","reviewed-destination-builder"],
  ["src/lib/tours/discovery.ts","www.klook.com","/en-IN/search/result/","const url = new URL(","validated-city-search-builder"],
 ];
 if(cleanUrl&&kind==="url-literal"&&adapterRules.some(([path,h,p,needle,role])=>file===path&&u.hostname===h&&u.pathname===p&&reviewedRole(file,line,kind,role,needle))){
  finding(file,line,kind,"verified-contextual-adapter",host);return;
 }
 // The reviewed official ferry fallback is a fixed operator link; it explicitly requires reconfirmation, not an exact prefilled booking.
 if(cleanUrl&&kind==="url-literal"&&file==="src/lib/travel/connected-transport-search.ts"&&u.hostname==="www.m2mferries.com"&&u.pathname==="/"&&reviewedRole(file,line,kind,"official-ferry-operator","const M2M_BOOKING=")){finding(file,line,kind,"verified-information",host);return;}
 // Exact pre-existing browser assertions and one offline transport fixture.
 // These are not runtime links; the baseline stays immutable and no path-wide
 // test exemption is introduced.
 if(cleanUrl&&kind==="url-literal"&&file==="scripts/link-sentinel-browser.mjs"&&u.hostname==="hotel.gthproglobal.com"&&u.pathname==="/"&&reviewedRole(file,line,kind,"browser-hotel-origin","assert.equal(target.origin,")){finding(file,line,kind,"verified-qa-origin-assertion",host);return;}
 if(cleanUrl&&kind==="url-literal"&&file==="scripts/link-sentinel-browser.mjs"&&u.hostname==="www.getyourguide.com"&&u.pathname==="/london-l57/fixture-london-tour-t123/"&&reviewedRole(file,line,kind,"browser-tour-fixture","assert.equal(product,")){finding(file,line,kind,"verified-qa-publisher-contract",host);return;}
 if(cleanUrl&&kind==="url-literal"&&file==="tests/connected-transport-search.test.mjs"&&u.hostname==="transport.gthproglobal.com"&&u.pathname==="/en/train/bangkok/chiang-mai"&&reviewedRole(file,line,kind,"offline-reviewed-train-fixture","const expectedLegacyTarget=")){finding(file,line,kind,"verified-qa-publisher-contract",host);return;}
 // This explicit relationship-verification link has no booking intent.
 if(cleanUrl&&file==="src/app/verification/page.tsx"&&u.hostname==="hotel.gthproglobal.com"&&u.pathname==="/"&&["href","url-literal"].includes(kind)&&reviewedRole(file,line,kind,"relationship-proof","Open hotel White Label")){finding(file,line,kind,"verified-information",host);return;}
 finding(file,line,kind,booking?(generic?"generic-booking-review":/^src\/lib\/(?:router|travel)\//.test(file)?"adapter-contract-review":"booking-bypass-review"):"external-review",host);
}
for(const file of names){
 let buffer;try{buffer=readFileSync(file);}catch{report.readFailures++;continue;}
 report.classified++;
 if(approved.has(file))actualBlobs.set(file,createHash("sha1").update("blob "+buffer.length+"\0").update(buffer).digest("hex"));
 if(buffer.includes(0)||/\.(?:png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|mp[34]|pdf|zip|gz|webm)$/i.test(file)){report.files.push({file,type:"binary"});continue;}
 let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(buffer);}catch{report.files.push({file,type:"non-utf8"});continue;}
 report.files.push({file,type:"text"});
 if(flags.has("--fix")&&file==="src/components/travel/TripAffiliateWidgets.tsx"){
  const old='href={tripDirectHref("hotels")!} target="_blank" rel="sponsored nofollow noopener noreferrer"';
  if(text.includes(old)){
   text=text.replace(old,'href="/app/hotels?view=booking"').replace('import {tripDirectHref} from "@/lib/travel/trip-direct-affiliate";','').replace("Browse hotels directly","Search hotels").replace("use the direct hotel link above","use the hotel search above");
   writeFileSync(file,text);report.fixes.push(file);
  }
 }
 currentSourceLines=text.split("\n");
 const ast=/\.(?:[cm]?[jt]sx?)$/i.test(file)&&!file.endsWith(".d.ts")?ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true):null;
 currentLiteralRoles=ast?collectLiteralRoles(file,ast):new Map();
 const lineAt=offset=>text.slice(0,offset).split("\n").length;
 for(const m of text.matchAll(/https?:\/\/[^\s"'<>\\\x60]+/gi))examine(file,lineAt(m.index),"url-literal",m[0],m.index);
 for(const m of text.matchAll(/(?:process\.env\.|env\.|secrets\.)([A-Z][A-Z0-9_]+)/g))finding(file,lineAt(m.index),"environment-reference","name-only");
 if(!ast)continue;
 const line=n=>ast.getLineAndCharacterOfPosition(n.getStart(ast)).line+1;
 const literal=n=>n&&ts.isStringLiteralLike(n)?n.text:n&&ts.isJsxExpression(n)?literal(n.expression):undefined;
 function visit(n){
  if(ts.isJsxAttribute(n)&&["href","src","action","formAction","onClick","onSubmit"].includes(n.name.getText(ast)))examine(file,line(n),n.name.getText(ast),literal(n.initializer));
  if(ts.isCallExpression(n)){
   const name=n.expression.getText(ast);
   if(/(?:^|\.)(?:redirect|permanentRedirect|push|replace|assign|open)$/.test(name)&&/redirect|router\.|location\.|window\.open/i.test(name))examine(file,line(n),"navigation-call",literal(n.arguments[0]));
  }
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&/^(?:window\.)?location(?:\.href)?$/.test(n.left.getText(ast)))examine(file,line(n),"location-assignment",literal(n.right));
  ts.forEachChild(n,visit);
 }
 visit(ast);
}
const counts={};for(const x of report.findings)counts[x.classification]=(counts[x.classification]??0)+1;
report.counts=counts;report.completeFileCoverage=report.tracked===report.classified&&report.readFailures===0;
mkdirSync("link-sentinel-report",{recursive:true});writeFileSync("link-sentinel-report/inventory.json",JSON.stringify(report,null,2));
console.log(JSON.stringify({tracked:report.tracked,classified:report.classified,readFailures:report.readFailures,counts,fixes:report.fixes.length}));
if(!report.completeFileCoverage)process.exitCode=1;
const blocking=report.findings.filter(f=>["booking-bypass-review","generic-booking-review","unsafe-scheme"].includes(f.classification));
const accepted=blocking.filter(f=>f.classification!=="unsafe-scheme"&&approved.get(f.file)===actualBlobs.get(f.file)&&approved.has(f.file));
const unresolved=blocking.filter(f=>!accepted.includes(f));
console.log(JSON.stringify({baselineAccepted:accepted.length,unresolved:unresolved.length,runtimeDynamicReview:report.findings.filter(f=>f.classification==="dynamic-review"&&f.file.startsWith("src/")).length}));
if(flags.has("--strict")&&unresolved.length){for(const f of unresolved)console.log("UNRESOLVED",f.file,f.line,f.kind,f.classification);process.exitCode=1;}
