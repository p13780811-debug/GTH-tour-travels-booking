// Read-only inventory by default; never print URL query values or secrets.
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import ts from "typescript";
const flags=new Set(process.argv.slice(2));
if([...flags].some(x=>!["--fix","--strict"].includes(x)))throw Error("Unknown option");
const names=execFileSync("git",["ls-files","-z"],{encoding:"utf8",maxBuffer:32*1024*1024}).split("\0").filter(Boolean).sort();
const report={version:1,tracked:names.length,classified:0,readFailures:0,files:[],findings:[],fixes:[]};
const bookingHost=/^(?:hotel\.gthproglobal\.com|transport\.gthproglobal\.com|(?:www\.)?(?:trip\.com|aviasales\.com|12go\.asia|bookaway\.com|klook\.com|getyourguide\.com|hopegoo\.com)|tp\.media|klook\.tpo\.lv)$/i;
function finding(file,line,kind,classification,host){report.findings.push({file,line,kind,classification,...(host?{host}:{})});}
function examine(file,line,kind,raw){
 if(typeof raw!=="string"){finding(file,line,kind,"dynamic-review");return;}
 if(/^(?:javascript|data):/i.test(raw.trim())){finding(file,line,kind,"unsafe-scheme");return;}
 let u;try{u=new URL(raw);}catch{if(/^(?:javascript|data):/i.test(raw))finding(file,line,kind,"unsafe-scheme");else if(raw.startsWith("/"))finding(file,line,kind,"internal-route");return;}
 if(!/^https?:$/.test(u.protocol))return;
 const host=u.username||u.password?undefined:u.hostname;
 const generic=/^\/(?:hotels|flights|trains|things-to-do)?\/?$/.test(u.pathname)&&!["placeId","hotelId","dcity","acity","q","query"].some(k=>u.searchParams.has(k));
 const booking=bookingHost.test(u.hostname);
 finding(file,line,kind,booking?(generic?"generic-booking-review":/^src\/lib\/(?:router|travel)\//.test(file)?"adapter-contract-review":"booking-bypass-review"):"external-review",host);
}
for(const file of names){
 let buffer;try{buffer=readFileSync(file);}catch{report.readFailures++;continue;}
 report.classified++;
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
if(flags.has("--strict")&&((counts["booking-bypass-review"]??0)+(counts["generic-booking-review"]??0)+(counts["unsafe-scheme"]??0)>0))process.exitCode=1;
