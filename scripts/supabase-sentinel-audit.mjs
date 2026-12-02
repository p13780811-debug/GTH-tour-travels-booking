#!/usr/bin/env node
// Inventory is intentionally metadata-only: no source literals, keys, SQL or
// record contents in stdout/artifacts. Heuristics are review leads, not proof
// of a DB call, query cost, RLS policy or runtime cache effectiveness.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import ts from "typescript";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:64*1024*1024});
const base=process.argv[2];
if(base&&!/^[0-9a-f]{40}$/.test(base))throw Error("Expected exact base SHA");
function scan(path,source){
 const findings=[];
 const add=(rule,line)=>findings.push({path,rule,line});
 if(/\.[cm]?[jt]sx?$/.test(path)){
  const file=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true);
  function visit(node){
   if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)){
    const name=node.expression.name.text;
    const line=file.getLineAndCharacterOfPosition(node.getStart(file)).line+1;
    if(name==="from"||name==="rpc")add("review-db-candidate",line);
    if(name==="select"&&node.arguments.length&&ts.isStringLiteralLike(node.arguments[0])&&node.arguments[0].text.trim()==="*")add("wildcard-select",line);
   }
   if(ts.isIdentifier(node)&&/^NEXT_PUBLIC_.*(?:SERVICE_ROLE|SECRET_KEY|PRIVATE_KEY)/i.test(node.text))add("public-secret-name",file.getLineAndCharacterOfPosition(node.getStart(file)).line+1);
   ts.forEachChild(node,visit);
  }
  visit(file);
 }else if(path.endsWith(".py")){
  source.split("\n").forEach((line,i)=>{
   if(/\.(?:table|from_|rpc)\s*\(/.test(line))add("review-db-candidate",i+1);
   if(/\.select\(\s*["']\*["']/.test(line))add("wildcard-select",i+1);
  });
 }
 return findings;
}
const eligible=path=>/\.(?:[cm]?[jt]sx?|py)$/.test(path);
const paths=git("ls-files","-z","src","scripts").split("\0").filter(p=>p&&eligible(p));
const findings=paths.flatMap(p=>scan(p,readFileSync(p,"utf8")));
const counts=Object.fromEntries(["review-db-candidate","wildcard-select","public-secret-name"].map(rule=>[rule,findings.filter(f=>f.rule===rule).length]));
console.log(JSON.stringify({scannedFiles:paths.length,counts,findings},null,2));
if(base){
 const oldPaths=new Set(git("ls-tree","-r","--name-only","-z",base,"--","src","scripts").split("\0"));
 const oldCounts=new Map();
 for(const path of paths.filter(p=>oldPaths.has(p))){
  const source=git("show",base+":"+path);
  for(const f of scan(path,source)){const key=f.path+"\0"+f.rule;oldCounts.set(key,(oldCounts.get(key)||0)+1);}
 }
 const current=new Map();
 for(const f of findings.filter(f=>f.rule!=="review-db-candidate")){const key=f.path+"\0"+f.rule;current.set(key,(current.get(key)||0)+1);}
 const violations=[...current].filter(([key,count])=>count>(oldCounts.get(key)||0)).map(([key,count])=>({path:key.split("\0")[0],rule:key.split("\0")[1],added:count-(oldCounts.get(key)||0)}));
 console.log(JSON.stringify({base,violations}));
 if(violations.length)process.exitCode=1;
}
