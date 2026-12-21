import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const port=3197,root=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:process.env,stdio:['ignore','pipe','pipe']});
let output='';server.stdout.on('data',chunk=>{output+=chunk;});server.stderr.on('data',chunk=>{output+=chunk;});
try{
 let ready=false;
 for(let i=0;i<40;i++){try{const r=await fetch(root+'/real-estate',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
 assert.ok(ready,'production server did not become ready');
 for(const [path,content] of [
  ['/real-estate','Submit your property for review'],
  ['/real-estate/post-property','Bulk Upload Your Property Inventory'],
  ['/real-estate/tools','Monthly repayment estimate'],
 ]){const r=await fetch(root+path,{signal:AbortSignal.timeout(15000)}); assert.equal(r.status,200,path); assert.ok((await r.text()).includes(content),path); }
 for(const path of ['/real-estate/registry','/real-estate/registry/compare','/api/real-estate/registry-preview','/api/upload','/seo-sitemaps/properties/0.xml']){
  const r=await fetch(root+path,{signal:AbortSignal.timeout(10000)}); assert.equal(r.status,404,path); assert.match(r.headers.get('cache-control')||'',/no-store/,path);
 }
} catch(error){console.error(error);console.error(output.slice(-2500));process.exitCode=1;}finally{server.kill('SIGTERM');}
