#!/usr/bin/env node
// No exclusions for broken local files or runtime native imports.
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import ts from "typescript";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:40*1024*1024});
const paths=git("ls-files","-z","src","packages/media-codec").split("\0").filter(Boolean);
const errors=[],dynamic=[];
const image=/^\/(?!\/)[^\s"'<>\x60]+\.(?:avif|webp|png|jpe?g|gif|svg|ico)(?:[?#].*)?$/i;
const local=value=>{try{return decodeURIComponent(value.split(/[?#]/)[0]);}catch{return value;}};
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const scan=(file,source,check=true)=>{
 const found=new Map();
 const add=(value,line)=>{if(!image.test(value))return;const p=local(value);found.set(p,(found.get(p)??0)+1);if(check&&(!p.startsWith("/")||p.includes("..")||!fs.existsSync("public"+p)||!fs.statSync("public"+p).isFile()))errors.push({file,line,kind:"broken-local",value:p});};
 if(/\.[cm]?[jt]sx?$/.test(file)){
  const sf=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith("tsx")?ts.ScriptKind.TSX:file.endsWith("jsx")?ts.ScriptKind.JSX:undefined);
  function visit(n){
   const line=sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
   if(ts.isStringLiteralLike(n)){
    add(n.text,line);
    if(check&&/^(?:sharp|@img\/sharp)(?:$|[-/])/.test(n.text))errors.push({file,line,kind:"native-sharp-reference",value:n.text});
   }
   if(check&&ts.isJsxAttribute(n)&&["src","poster"].includes(n.name.getText(sf))&&n.initializer&&ts.isJsxExpression(n.initializer)&&n.initializer.expression&&!ts.isStringLiteralLike(n.initializer.expression))dynamic.push({file,line});
   ts.forEachChild(n,visit);
  }
  visit(sf);
 }else if(/\.(?:css|scss|json|html|mdx)$/.test(file)){
  for(const m of source.matchAll(/(?:["']|url\(\s*)(\/[^\s"'<>\x60)]+\.(?:avif|webp|png|jpe?g|gif|svg|ico)(?:[?#][^\s"'<>\x60)]*)?)/gi))add(m[1],source.slice(0,m.index).split("\n").length);
 }
 return found;
};
const base=process.env.GTH_MEDIA_BASE||"origin/main";
let scanned=0;
for(const file of paths){
 const source=fs.readFileSync(file,"utf8");scanned++;
 const current=scan(file,source);
 // Existing UI literals are tracked, not silently accepted as new bypasses.
 if(/^(?:src\/app|src\/components)\//.test(file)&&/\.[jt]sx$/.test(file)){
  let before="";try{before=git("show",base+":"+file);}catch{}
  const previous=scan(file,before,false);
  for(const [value,count] of current)if(count>(previous.get(value)??0))errors.push({file,kind:"new-hardcoded-ui-image",value,count});
 }
}
const manifest=JSON.parse(fs.readFileSync("src/lib/media/transport-assets.json","utf8")).assets;
const modes=["flights","train","bus","ferry","cruises","cars","transfers"],hashes=new Set();
for(const mode of modes){
 const entries=manifest.filter(a=>a.category===mode);
 if(entries.length<2)errors.push({kind:"insufficient-reviewed-pool",mode,count:entries.length});
 }
// The same checks cover every reviewed category, including app discovery.
for(const a of manifest){
  const path="public/images/transport/"+a.file;
  if(!/^[a-z]+-\d{2}\.webp$/.test(a.file)||!fs.existsSync(path)){errors.push({kind:"missing-licensed-photo",path});continue;}
  const b=fs.readFileSync(path);
  if(a.reviewStatus!=="approved"||!a.author||a.width!==960||a.height!==540||a.bytes!==b.length||a.sha256!==digest(b)||hashes.has(a.sha256)||!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(a.sourcePage)||!/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)\/|publicdomain\/(?:zero|mark)\/1\.0\/)$/.test(a.licenseUrl)||b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,12)!=="WEBP")errors.push({kind:"invalid-licensed-photo",path});
  hashes.add(a.sha256);
}
const locations=JSON.parse(fs.readFileSync("src/lib/media/location-assets.json","utf8")).assets;
const aliases=JSON.parse(fs.readFileSync("src/lib/media/app-asset-index.json","utf8"));
for(const a of locations){
 const validPath=/^\/images\/locations\/[a-z0-9]+(?:-[a-z0-9]+)*--[1-9]\.webp$/.test(a.path);
 const path="public"+a.path;
 if(!validPath||!fs.existsSync(path)){errors.push({kind:"missing-location-photo",path});continue;}
 const b=fs.readFileSync(path),blob=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 const commons=a.source==="Wikimedia Commons"&&/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(a.sourcePage)&&/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)\/|publicdomain\/(?:zero|mark)\/1\.0\/)$/.test(a.licenseUrl);
 const pexels=a.source==="Pexels"&&/^https:\/\/www\.pexels\.com\/photo\//.test(a.sourcePage)&&a.license==="Pexels License"&&a.licenseUrl==="https://www.pexels.com/license/";
 if(a.reviewStatus!=="approved"||!a.author?.trim()||a.width!==960||a.height!==540||a.bytes!==b.length||b.length>350000||a.sha256!==digest(b)||hashes.has(a.sha256)||a.gitBlob!==blob||aliases[a.path]!==blob||!commons&&!pexels||!/^https:\/\/en\.wikipedia\.org\/wiki\//.test(a.sourceEntity)||!/^\d{4}-\d{2}-\d{2}$/.test(a.reviewedAt)||!a.entity||!["city","venue"].includes(a.entity.kind)||!a.entity.city?.trim()||!/^([A-Z]{2})$/.test(a.entity.country)||b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,12)!=="WEBP")errors.push({kind:"invalid-location-photo",path});
 hashes.add(a.sha256);
}
const report={files:scanned,licensedPhotos:hashes.size,exactLocationPhotos:locations.length,errors,dynamicImageExpressions:dynamic};
fs.mkdirSync("/tmp/gth-media-audit",{recursive:true});fs.writeFileSync("/tmp/gth-media-audit/static.json",JSON.stringify(report,null,2));
console.log(JSON.stringify({files:scanned,licensedPhotos:hashes.size,errors:errors.length,dynamicImageExpressions:dynamic.length},null,2));
for(const error of errors)console.error(JSON.stringify(error));
if(errors.length)process.exitCode=1;
