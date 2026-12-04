import {readFileSync,existsSync} from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
const cache=new Map();
export function load(file){
 const target=path.resolve(file);if(cache.has(target))return cache.get(target).exports;
 if(target.endsWith('.json'))return {default:JSON.parse(readFileSync(target,'utf8'))};
 const loadedModule={exports:{}};cache.set(target,loadedModule);
 const require=specifier=>{
  const raw=specifier.startsWith('@/')?path.resolve('src',specifier.slice(2)):path.resolve(path.dirname(target),specifier);
  const next=[raw,raw+'.ts',raw+'.json'].find(file=>existsSync(file));if(!next)throw Error('Unexpected dependency '+specifier);return load(next);
 };
 vm.runInNewContext(ts.transpileModule(readFileSync(target,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:loadedModule,exports:loadedModule.exports,require,URL,URLSearchParams,process:{env:{}}});return loadedModule.exports;
}
