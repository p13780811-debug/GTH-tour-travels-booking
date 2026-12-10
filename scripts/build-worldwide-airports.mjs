/** Public-domain OurAirports snapshot, offline build only. See https://ourairports.com/data/ */
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
export const SOURCE="https://raw.githubusercontent.com/davidmegginson/ourairports-data/e92760ca151bf36fc4db60a3083917f4749e3dbb/airports.csv";
function parseCsv(csv){
 const rows=[];let row=[],field="",quoted=false,afterQuote=false;
 for(let i=0;i<csv.length;i++){
  const c=csv[i];
  if(quoted){if(c==='"'){if(csv[i+1]==='"'){field+='"';i++;}else{quoted=false;afterQuote=true;}}else field+=c;continue;}
  if(c==='"'&&!field&&!afterQuote){quoted=true;continue;}
  if(c===","){row.push(field);field="";afterQuote=false;continue;}
  if(c==="\r"&&csv[i+1]==="\n")continue;
  if(c==="\n"){rows.push([...row,field]);row=[];field="";afterQuote=false;continue;}
  if(afterQuote||c==='"')throw Error("Malformed CSV quoting");
  field+=c;
 }
 if(quoted)throw Error("Unterminated CSV quote");
 if(row.length||field||afterQuote)rows.push([...row,field]);
 return rows;
}
export function buildAirportRows(csv){
 const rows=parseCsv(csv.replace(/^\uFEFF/,"")),header=rows.shift()??[];
 const fields=["type","name","latitude_deg","longitude_deg","iso_country","municipality","scheduled_service","iata_code"];
 const indexes=Object.fromEntries(fields.map(key=>[key,header.indexOf(key)]));
 if(fields.some(key=>indexes[key]<0||header.indexOf(key)!==header.lastIndexOf(key)))throw Error("Missing or duplicate source column");
 const map=new Map();
 for(const row of rows){
  if(row.length!==header.length)throw Error("Malformed airport source row");
  const get=key=>row[indexes[key]];
  if(get("scheduled_service")!=="yes"||!["small_airport","medium_airport","large_airport","seaplane_base"].includes(get("type")))continue;
  const code=get("iata_code"),country=get("iso_country"),latText=get("latitude_deg"),lonText=get("longitude_deg"),name=get("name").trim(),city=get("municipality").trim();
  if(!/^[A-Z]{3}$/.test(code)||!/^[A-Z]{2}$/.test(country)||!latText.trim()||!lonText.trim()||!name)continue;
  const lat=Number(latText),lon=Number(lonText);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)continue;
  if(map.has(code))throw Error("Ambiguous commercial IATA: "+code);
  map.set(code,[code,name,city,country,Number(lat.toFixed(6)),Number(lon.toFixed(6))]);
 }
 return [...map.values()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
}
export function encodeAirportRows(rows){return "[\n"+rows.map(row=>JSON.stringify(row)).join(",\n")+"\n]\n";}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length>3)throw Error("Usage: node scripts/build-worldwide-airports.mjs [airports.csv]");
 const csv=process.argv[2]?await readFile(process.argv[2],"utf8"):await (async()=>{
  const response=await fetch(SOURCE,{signal:AbortSignal.timeout(60000),redirect:"error"});
  if(!response.ok)throw Error("OurAirports download failed: "+response.status);
  return response.text();
 })();
 if(Buffer.byteLength(csv)>30_000_000)throw Error("Airport source exceeds size budget");
 const rows=buildAirportRows(csv);
 if(rows.length<3500)throw Error("Worldwide coverage below 3500");
 const output=encodeAirportRows(rows);
 await writeFile(fileURLToPath(new URL("../src/data/worldwide-airports.json",import.meta.url)),output,"utf8");
 await mkdir(fileURLToPath(new URL("../public/reference/",import.meta.url)),{recursive:true});
 await writeFile(fileURLToPath(new URL("../public/reference/worldwide-airports.json",import.meta.url)),output,"utf8");
 console.log(JSON.stringify({airports:rows.length,bytes:Buffer.byteLength(output),missingMunicipality:rows.filter(row=>!row[2]).length,source:SOURCE}));
}
