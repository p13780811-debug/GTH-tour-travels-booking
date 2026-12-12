import "server-only";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createWorldwideAirportResolver,validAirportIata,validAirportSearch} from "./arrival-marketplace";

// Immutable public-domain reference: deployment asset, not Worker JS.
const assetPath="/reference/worldwide-airports.json";
type Resolver=ReturnType<typeof createWorldwideAirportResolver>;
type AssetContext={env?:{ASSETS?:{fetch(request:Request):Promise<Response>};GTH_CLOUDFLARE_INGRESS?:string}};
let pending:Promise<Resolver>|undefined;
async function load():Promise<Resolver>{
 const context=Reflect.get(globalThis,Symbol.for("__cloudflare-context__")) as AssetContext|undefined;
 const assets=context?.env?.ASSETS;
 let raw:string;
 if(assets){
  const response=await assets.fetch(new Request("https://www.gthproglobal.com"+assetPath));
  if(!response.ok||Number(response.headers.get("content-length")||0)>500000)throw Error("Airport reference unavailable");
  raw=await response.text();
 }else{
  if(process.env.GTH_CLOUDFLARE_INGRESS==="1"||context?.env?.GTH_CLOUDFLARE_INGRESS==="1")throw Error("Airport asset binding unavailable");
  raw=await readFile(join(process.cwd(),"public","reference","worldwide-airports.json"),"utf8");
 }
 if(raw.length>500000)throw Error("Airport reference too large");
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows)||rows.length<3500||rows.length>10000)throw Error("Airport coverage invalid");
 return createWorldwideAirportResolver(rows);
}
function resolver(){
 if(!pending)pending=load().catch(error=>{pending=undefined;throw error;});
 return pending;
}
export async function resolveWorldwideAirport(code:unknown){return validAirportIata(code)?(await resolver()).get(code):null;}
export async function nearbyWorldwideAirports(code:unknown){return validAirportIata(code)?(await resolver()).nearby(code):[];}
export async function searchWorldwideAirports(query:unknown){return validAirportSearch(query)?(await resolver()).search(query):[];}
