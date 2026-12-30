// Run from the repo root with Node 24. No credentials or live data.
import {strict as assert} from "node:assert"
import {execFileSync} from "node:child_process"
import {readFileSync,mkdtempSync,rmSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {DatabaseSync} from "node:sqlite"
import {loadTenderTs as load} from "../../tests/helpers/tender-upgrade-loader.mjs"

const env={}
const database=load("src/lib/catalogue/database.ts",{"server-only":{}},{[Symbol.for("__cloudflare-context__")]:{env}})
const search=load("src/lib/real-estate/registry-search.ts")
const registry=load("src/lib/real-estate/registry-d1.ts",{"../catalogue/database":database,"./registry-search":search})
const travel=load("src/lib/travel/osm-d1.ts",{"../catalogue/database":database})
const {isRegistrySource}=load("src/lib/real-estate/registry-source.ts")
assert.equal(isRegistrySource({source_type:"manual",rera_id:"P00000000001"}),true)
assert.equal(isRegistrySource({source_type:"manual"}),false)
assert.equal(registry.registryDatabase(),null)
assert.equal(travel.attractionsDatabase(),null)
env.GTH_MAHARERA_READS=env.GTH_ATTRACTIONS_READS="enabled"
assert.throws(()=>registry.registryDatabase())
assert.throws(()=>travel.attractionsDatabase())
const dir=mkdtempSync(join(tmpdir(),"catalogue-"))
const connections=[]
try{
 execFileSync("python3",["-c",`
from pathlib import Path
import sys
from d1_stage import ATTRACTIONS,REGISTRY,build
base=Path(sys.argv[1])
r=dict(slug="garden",title="Palava Garden",state="Maharashtra",source_type="registry",ingestion_source="MahaRERA",district="Thane",taluka="Kalyan",pin_code="421201",rera_id="P00000000001")
a=dict(name="O'Brien Park",city="Mumbai",country_name="India",country_code="IN",latitude=19.1,longitude=72.9,is_public=True,is_community_directory=True)
for name,cols,items in [("registry",REGISTRY,[r]),("attractions",ATTRACTIONS,[dict(a,source_id="node/"+str(i)) for i in (1,2)])]:
 build(name,[tuple(row.get(c) for c in cols) for row in items],len(items),base/name)
`,dir],{cwd:"scripts/catalogue"})
 function db(name){
  const conn=new DatabaseSync(":memory:")
  connections.push(conn)
  conn.exec(readFileSync(join(dir,name,"import.sql"),"utf8"))
  return {prepare(sql){
   const statement=conn.prepare(sql)
   const bind=(...params)=>({all:async()=>({success:true,results:statement.all(...params)})})
   return {bind,...bind()}
  }}
 }
 env.GTH_MAHARERA=db("registry")
 env.GTH_ATTRACTIONS=db("attractions")
 const r=registry.registryDatabase(),a=travel.attractionsDatabase()
 for(const q of ["Palava","P00000000001","Thane"]){
  const rows=await registry.searchD1(r,search.parseRegistryFilters({q}).filters)
  assert.equal(rows[0].slug,"garden")
  assert.equal("raw_json" in rows[0],false)
 }
 assert.equal((await registry.recordsBySlug(r,["garden"])).length,1)
 assert.equal((await registry.recordsBySlug(r,["garden' OR 1=1 --"])).length,0)
 assert.throws(()=>registry.recordsBySlug(r,["a","b","c","d"]))
 const places=await travel.attractionRows(a,{q:"O'Brien",city:"mumbai",after:"node/1"},2)
 assert.equal(places.length,1)
 assert.equal(places[0].source_id,"node/2")
 assert.equal(places[0].latitude,19.1)
 assert.equal((await travel.attractionCities(a,{country:"IN"})).items[0].records,2)
 assert.equal((await travel.attractionCountries(a))[0].records,2)
 assert.equal((await travel.attractionRows(a,{},1,0,"node/9")).length,0)
 console.log("Synthetic registry and attraction reader checks passed")
}finally{
 for(const conn of connections)conn.close()
 rmSync(dir,{recursive:true,force:true})
}
