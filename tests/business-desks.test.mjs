import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const read=p=>fs.readFileSync(p,"utf8");
function load(file,mocks={}){
  const out={};
  const {outputText}=ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  new Function("exports","require",outputText)(out,id=>{
    if(Object.hasOwn(mocks,id))return mocks[id];
    if(id.startsWith("@/"))return load("src/"+id.slice(2)+".ts",mocks);
    const local=file.slice(0,file.lastIndexOf("/")+1)+id.slice(2)+".ts";
    return load(local,mocks);
  });
  return out;
}
const model=load("src/lib/business/model.ts");
const {parse,restore,archive,calendar}=load("src/lib/business/input.ts");
const entry={action:"save",desk:"travel",title:"Test trip",place:"Tokyo",due:"2027-01-01",step:1,currency:"JPY",amount:20.4,units:3,notes:""};
test("worldwide quotes and local currency rules",()=>{
  assert.equal(model.total(parse(entry).row),61.2);
  assert.equal(parse({...entry,desk:"tender",units:1}).row.currency,"JPY");
  assert.equal(parse({...entry,desk:"estate",units:1,currency:"INR"}).row.currency,"INR");
  for(const patch of [{desk:"estate",units:1},{units:0},{step:4},{amount:0.001},{amount:-1},{due:"2027-02-29"},{title:"<script>"},{notes:"x".repeat(501)},{owner_id:"spoof"},{desk:"constructor"},{currency:"ZZZ"}]){
    assert.throws(()=>parse({...entry,...patch}));
  }
});
test("exports isolate desks and escape formulas and quotes",()=>{
  const csv=model.exportRows([{...entry,title:'=TEST("x")'},{...entry,title:"secret",desk:"estate"}],"travel");
  assert.ok(csv.includes(`"'=TEST(""x"")"`));assert.ok(!csv.includes("secret"));
});

const record={...parse(entry).row,id:"11111111-1111-4111-8111-111111111111",version:1};
test("backup preserves all desks and rejects duplicates and invalid fields",()=>{
  const list=[record,{...record,id:"22222222-2222-4222-8222-222222222222",desk:"tender",units:1}];
  assert.deepEqual(restore(archive(list)),list);
  assert.throws(()=>restore(archive([record,record])));
  for(const patch of [{id:"bad"},{action:"remove"},{notes:"bad\r\ntext"},{desk:"sports"},{version:null},{amount:-5}]){
    assert.throws(()=>restore(archive([{...record,...patch}])));
  }
});
test("calendar uses date without time zone conversion and excludes private notes",()=>{
  const ics=calendar({...record,title:"Trip, India; "+"य".repeat(50),notes:"secret"});
  assert.match(ics,/DTSTART;VALUE=DATE:20270101/);
  assert.ok(ics.includes("Trip\\, India\\;"));
  assert.ok(!ics.includes("secret"));
  assert.ok(ics.split("\r\n").every(l=>Buffer.byteLength(l)<=75));
});
test("local pilot rejects order and billing operations",()=>{
  for(const action of ["order","billing"])assert.throws(()=>parse({action}));
});
