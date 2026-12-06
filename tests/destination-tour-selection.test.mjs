import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const source=readFileSync(new URL("../src/lib/tours/destination-tour-selection.ts",import.meta.url),"utf8");
const mod={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{
 exports:mod.exports,module:mod,require(name){
  assert.equal(name,"../destinations/visual-media");
  return {isIllustrativeVisual:value=>value.startsWith("/images/editorial/"),
   distinctPickImage:(value,seen)=>{if(seen.has(value))return null;seen.add(value);return value;}};
 }
});
const select=mod.exports.selectDestinationTourCards;
const card=(id,image,title=id)=>({id,title,href:"https://example.org/"+id,image});
test("tour cards prefer real distinct photos beyond the previous first three and keep compact exact product links",()=>{
 const input=[card("link",null),card("a","https://example.org/a.jpg"),card("duplicate","https://example.org/a.jpg"),card("b","https://example.org/b.jpg"),card("c","https://example.org/c.jpg"),card("fake","/images/editorial/tour.svg")];
 const result=select(input);
 assert.deepEqual(Array.from(result,p=>p.id),["a","b","c","link","duplicate","fake"]);
 assert.equal(result.filter(p=>p.image).length,3);
 assert.equal(result[4].image,null);
 assert.equal(result[5].image,null);
});
test("bounded and deduplicated; empty source never creates inventory",()=>{
 assert.equal(select([]).length,0);
 const input=Array.from({length:10},(_,i)=>card(String(i),"https://example.org/"+i+".jpg"));
 assert.equal(select(input).length,6);
 assert.equal(select([input[0],card("copy","https://example.org/other.jpg",input[0].title)]).length,1);
});
