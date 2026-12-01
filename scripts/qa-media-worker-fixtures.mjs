import assert from "node:assert/strict";
import sharp from "sharp"; // Offline test input generator; not application code.
import {performance} from "node:perf_hooks";
const url="http://127.0.0.1:8787/api/task02-local-codec-probe";
for(const kind of ["jpeg","png","webp"]){
 const input=await sharp({create:{width:2000,height:2000,channels:3,background:"#1278b3"}}).withMetadata({orientation:6}).toFormat(kind).toBuffer();
 const start=performance.now();
 const res=await fetch(url,{method:"POST",headers:{"content-type":"image/"+kind},body:input,signal:AbortSignal.timeout(45000)});
 if(res.status!==200)throw new Error(kind+" actual workerd response "+res.status+": "+(await res.text()).slice(0,1000));
 const b=Buffer.from(await res.arrayBuffer());
 assert.equal(b.toString("ascii",8,12),"WEBP");
 const m=await sharp(b).metadata();
 assert.equal(m.width,1600);assert.equal(m.height,1600);
 assert.ok(!m.exif&&!m.xmp&&!m.icc);
 console.log(JSON.stringify({kind,inputBytes:input.length,outputBytes:b.length,wallMs:Math.round(performance.now()-start),worker:"local workerd through OpenNext"}));
}
const svg=await fetch(url,{method:"POST",headers:{"content-type":"image/png"},body:"<svg xmlns='http://www.w3.org/2000/svg'/>"});
assert.equal(svg.status,422);
