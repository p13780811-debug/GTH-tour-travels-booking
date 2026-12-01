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
  if(baseline.sourceCommit!=="803ee76a0b23969eb30e2d6c8caac13ec9ef9b6c")throw Error("Unexpected bootstrap snapshot");
  for(const e of baseline.entries)if(execFileSync("git",["rev-parse",baseline.sourceCommit+":"+e.path],{encoding:"utf8"}).trim()!==e.blob)throw Error("Baseline entry differs from immutable source: "+e.path);
 }
}
const actualBlobs=new Map();
const roleCounts=new Map();
let currentSourceLines=[];
function reviewedRole(file,line,kind,role,needle,max=1){
 if(!currentSourceLines[line-1]?.includes(needle))return false;
 const key=file+":"+kind+":"+role;
 const seen=roleCounts.get(key)??0;roleCounts.set(key,seen+1);return seen<max;
}
const registrySource=readFileSync("src/lib/router/providerRegistry.ts","utf8");
const registryHosts=new Set([...registrySource.matchAll(/allowedHosts:\s*\[([^\]]*)\]/g)].flatMap(m=>[...m[1].matchAll(/"([a-z0-9.-]+)"/gi)].map(v=>v[1].toLowerCase())));
const providerDomain=/(?:^|\.)(?:trip\.com|aviasales\.com|12go\.asia|bookaway\.com|klook\.com|getyourguide\.com|hopegoo\.com|tiqets\.com|wegotrip\.com|kkday\.com|gocity\.com|kiwitaxi\.com|intui\.travel|welcomepickups\.com|gettransfer\.com|qeeq\.com|localrent\.com|tp\.media|tpo\.lv|jdoqocy\.com|booking\.com|viator\.com|expedia\.com)$/i;
const bookingHost={test:host=>registryHosts.has(host.toLowerCase())||providerDomain.test(host)||host==="hotel.gthproglobal.com"||host==="transport.gthproglobal.com"};
function finding(file,line,kind,classification,host){report.findings.push({file,line,kind,classification,...(host?{host}:{})});}
function examine(file,line,kind,raw){
 if(typeof raw!=="string"){finding(file,line,kind,"dynamic-review");return;}
 if(/^(?:javascript|data):/i.test(raw.trim())){finding(file,line,kind,"unsafe-scheme");return;}
 let u;try{u=new URL(raw.startsWith("//")?"https:"+raw:raw);}catch{if(/^(?:javascript|data):/i.test(raw))finding(file,line,kind,"unsafe-scheme");else if(raw.startsWith("/"))finding(file,line,kind,"internal-route");return;}
 if(!/^https?:$/.test(u.protocol))return;
 const host=u.username||u.password?undefined:u.hostname;
 const generic=/^\/(?:hotels|flights|trains|things-to-do)?\/?$/.test(u.pathname)&&!["placeId","hotelId","dcity","acity","q","query"].some(k=>u.searchParams.has(k));
 const booking=bookingHost.test(u.hostname);
 // Exact, purpose-specific non-navigation contracts. Never match a provider
 // host alone, or a generic href used outside the informational page.
 const cleanUrl=u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash;
 const serviceEndpoint=cleanUrl&&kind==="url-literal"&&u.hostname==="app.wegotrip.com"&&u.pathname==="/api/v2"&&["scripts/tours/catalog_engine.py","scripts/tours/india_first_sync.py","src/lib/tours/supplier-products.ts"].includes(file)&&reviewedRole(file,line,kind,"supplier-api",file.endsWith(".py")?"API = ":"export const WEGOTRIP_API=");
 const documentation=cleanUrl&&kind==="url-literal"&&file==="src/lib/router/providerRegistry.ts"&&u.hostname==="www.trip.com"&&u.pathname==="/partners/help/faq/tools"&&reviewedRole(file,line,kind,"official-doc","contract:");
 const widgetScript=cleanUrl&&file==="src/app/cruises/layout.tsx"&&(kind==="url-literal"||kind==="src")&&u.hostname==="widget.getyourguide.com"&&u.pathname==="/dist/pa.umd.production.min.js"&&reviewedRole(file,line,kind,"supplier-sdk","<script async defer src=");
 if(serviceEndpoint||documentation||widgetScript){finding(file,line,kind,"verified-non-booking",host);return;}
 const originRules=[
  ["src/app/go/transport/search/route.ts","12go.asia","const PROVIDER_ORIGIN = ","12go-base"],
  ["src/lib/router/deepLinkFactory.ts","transport.gthproglobal.com","const target=new URL(path,","transport-base"],
  ["src/lib/router/deepLinkFactory.ts","12go.asia","fallback=new URL(path,","12go-base"],
  ["src/lib/router/deepLinkFactory.ts","transport.gthproglobal.com",'const response=await fetcher(',"transport-health-probe"],
  ["src/lib/router/flagshipGroundAdapter.ts","www.klook.com","new URL(pass.path,","rail-pass-base"],
  ["src/lib/router/flagshipGroundAdapter.ts","transport.gthproglobal.com","const primary = new URL(path,","transport-base"],
  ["src/lib/router/flagshipGroundAdapter.ts","12go.asia","const direct = new URL(path,","12go-base"],
  ["src/lib/travel/hotel-whitelabel.ts","hotel.gthproglobal.com","export const HOTEL_BOOKING_ORIGIN = ","hotel-base"],
  ["src/lib/travel/marketplace-hotel-handoff.ts","hotel.gthproglobal.com","if(url.origin!==","hotel-origin-check"],
  ["src/lib/flights/fare-search.ts","www.aviasales.com","new URL(link,","flight-base"],
  ["src/lib/flights/fare-search.ts","www.aviasales.com","url.origin ===","flight-origin-check"],
  ["src/lib/tours/destination-partner-catalog.ts","www.klook.com","url.origin ===","product-origin-check"],
  ["src/lib/tours/destination-partner-catalog.ts","www.getyourguide.com","url.origin !==","product-origin-check"],
  ["src/lib/travel/partner-search.ts","www.klook.com","url.origin","klook-origin-check"],
  ["src/lib/travel/stadium-affiliates.ts","www.getyourguide.com","destination.origin !==","stadium-origin-check"],
  ["src/components/travel/IndianWaters.tsx","www.getyourguide.com","sourceUrl.startsWith(","provider-identity"],
  ["src/components/travel/IndianWaters.tsx","www.getyourguide.com","sourceUrl?.startsWith(","provider-identity-check"],
 ];
 if(cleanUrl&&kind==="url-literal"&&u.pathname==="/"&&originRules.some(([path,hostName,needle,role])=>file===path&&u.hostname===hostName&&reviewedRole(file,line,kind,role,needle))){
  finding(file,line,kind,"verified-adapter-origin",host);return;
 }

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
 const lineAt=offset=>text.slice(0,offset).split("\n").length;
 for(const m of text.matchAll(/https?:\/\/[^\s"'<>\\\x60]+/gi))examine(file,lineAt(m.index),"url-literal",m[0]);
 for(const m of text.matchAll(/(?:process\.env\.|env\.|secrets\.)([A-Z][A-Z0-9_]+)/g))finding(file,lineAt(m.index),"environment-reference","name-only");
 if(!/\.(?:[cm]?[jt]sx?)$/i.test(file)||file.endsWith(".d.ts"))continue;
 const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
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
