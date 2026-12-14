import {readFileSync} from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const read=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");
export function loadGroundModule(path,imports={}){
 const mod={exports:{}};
 vm.runInNewContext(ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:mod,exports:mod.exports,Date,URL,URLSearchParams,Response,btoa,atob,require:n=>{if(Object.hasOwn(imports,n))return imports[n];throw Error(n);}});
 return mod.exports;
}
export function loadConnectedGround(){
 const stations=loadGroundModule("src/lib/travel/rail-stations.ts");
 const rail=loadGroundModule("src/lib/travel/rail-booking-choices.ts",{"./rail-stations":stations});
 const book=loadGroundModule("src/lib/travel/bookaway-routes.ts");
 const data=loadGroundModule("src/lib/travel/transport-console-data.ts");
 const terminals=loadGroundModule("src/lib/travel/transport-terminals.ts");
 const trip=loadGroundModule("src/lib/travel/trip-direct-affiliate.ts");
 const wl=loadGroundModule("src/lib/travel/hotel-whitelabel.ts");
 const hotel=loadGroundModule("src/lib/travel/hotel-routing.ts",{"./hotel-whitelabel":wl});
 return loadGroundModule("src/lib/travel/connected-transport-search.ts",{"./rail-stations":stations,"./rail-booking-choices":rail,"./bookaway-routes":book,"./transport-console-data":data,"./transport-terminals":terminals,"./trip-direct-affiliate":trip,"./hotel-routing":hotel});
}
