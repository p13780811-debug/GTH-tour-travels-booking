/** Offline WebP derivatives of existing repository images. This does not grant
 * new rights, verify a venue, fetch a provider or change an original file. */
import {readFile,writeFile,mkdir,readdir} from "node:fs/promises";
import sharp from "sharp";
import {createHash} from "node:crypto";
const folder="public/images/app";
await mkdir(folder,{recursive:true});
const cityPhotos={};
for(const file of (await readdir("public/images/cities")).filter(file=>/^[a-z0-9-]+\.jpg$/.test(file)).sort()){
 const city=file.slice(0,-4),source="/images/cities/"+file,output=`/images/app/${city}-420.webp`;
 await sharp("public"+source).rotate().resize(420,280,{fit:"cover",withoutEnlargement:true}).webp({quality:76}).toFile("public"+output);
 cityPhotos[source]=output;
}
const originalIndex=JSON.parse(await readFile("src/lib/media/local-asset-index.json","utf8"));
const aliases=Object.fromEntries(Object.entries(cityPhotos).filter(([source])=>Object.hasOwn(originalIndex,source)).map(([source,target])=>[target,originalIndex[source]]));
// Keep reviewed exact-location assets registered by their actual Git blob.
// A conversion or filename never upgrades an unreviewed candidate.
const locations=JSON.parse(await readFile("src/lib/media/location-assets.json","utf8"));
for(const photo of locations.assets){
 if(photo.reviewStatus!=="approved")continue;
 if(!/^\/images\/locations\/[a-z0-9-]+--[1-9]\.webp$/.test(photo.path))throw Error("Invalid location asset path");
 const bytes=await readFile("public"+photo.path);
 const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(blob!==photo.gitBlob||createHash("sha256").update(bytes).digest("hex")!==photo.sha256)throw Error("Reviewed location asset changed: "+photo.path);
 aliases[photo.path]=blob;
}
await writeFile("src/lib/media/app-asset-index.json",JSON.stringify(aliases,null,2)+"\n");
await writeFile("src/lib/mobile/city-photos.json",JSON.stringify(cityPhotos,null,2)+"\n");
await writeFile("src/lib/mobile/city-media.ts",'/** Generated local city photography map. */\nimport cityPhotos from "./city-photos.json";\nexport function appCityImage(source:string):string{return (cityPhotos as Readonly<Record<string,string>>)[source]||source;}\n');
console.log("Prepared",Object.keys(cityPhotos).length,"local city WebP derivatives and central source-identity aliases.");
