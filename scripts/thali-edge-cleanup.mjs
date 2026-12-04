/** Retire only our unused staging instance, restoring its exact pre-task version. */
import {connection,existingKey} from './thali-edge-bootstrap.mjs';
const expected={"proxy.mjs": "3c4f823e8491d7289b522b6b0febc8de3631cbc0e1fdaaff043a0d4c63ec0b23", "thali-edge-protocol.mjs": "53d8f4e43d73b7f0a6d7420cc4c5788330134ece7fb3e57d1a85866bf7167d2c"};
const {account,token}=connection(process.env);
const base='/accounts/'+account+'/workers/scripts/thali-treats-palava';
async function raw(method,path,body){
 const r=await fetch('https://api.cloudflare.com/client/v4'+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('Staging cleanup API HTTP '+r.status);
 return r;
}
async function api(method,path,body){const d=await(await raw(method,path,body)).json();if(d.success!==true)throw Error('Staging cleanup rejected');return d.result;}
async function verifyRetired(){
 const state=await api('GET',base+'/deployments');const versions=state.deployments?.[0]?.versions||[];
 const subdomain=await api('GET',base+'/subdomain');
 if(versions.length!==1||versions[0].version_id!=='01ba8755-f833-4a8e-a2b4-798ce50de914'||versions[0].percentage!==100||subdomain.enabled!==false)throw Error('Original staging deployment/endpoint retirement not verified');
 const domains=await api('GET','/accounts/'+account+'/workers/domains');
 if(domains.some(d=>d.service==='thali-treats-palava'))throw Error('Retired staging instance is still routed');
 if(!domains.some(d=>d.hostname==='thali.gthproglobal.com'&&d.service==='thali-domain-edge'))throw Error('Active branded mapping missing');
 console.log('Original placeholder code version and disabled endpoint verified; isolated branded domain remains active.');
}
if(process.argv.includes('--verify')){await verifyRetired();process.exit(0);}
const settings=await api('GET',base+'/settings');
let key;try{key=existingKey(settings.bindings);}catch{console.log('Old instance is no longer our staging proxy; preserved.');process.exit(0);}
if(key!=='MCowBQYDK2VwAyEAgVuQaZY2nYt4e5-3INNJE49MQjR0VfJ52P0BflwodSw')throw Error('Old staging identity mismatch; preserved');
const domains=await api('GET','/accounts/'+account+'/workers/domains');
const zones=await api('GET','/zones?name=gthproglobal.com&account.id='+account);
if(zones.length!==1)throw Error('Zone not verified');
const routes=await api('GET','/zones/'+zones[0].id+'/workers/routes');
if(domains.some(d=>d.service==='thali-treats-palava')||routes.some(r=>r.script==='thali-treats-palava'))throw Error('Old staging instance now has a route; preserved');
const parts=await(await raw('GET',base)).formData();
for(const[name,hash]of Object.entries(expected)){
 const part=parts.get(name)||[...parts.values()].find(value=>typeof value!=='string'&&value.name===name);if(!part)throw Error('Old code could not be identified');
 const bytes=typeof part==='string'?new TextEncoder().encode(part):await part.arrayBuffer();const actual=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
 if(actual!==hash)throw Error('Old staging code changed; preserved');
}
await api('POST',base+'/subdomain',{enabled:false,previews_enabled:false});
await api('POST',base+'/deployments',{strategy:'percentage',versions:[{version_id:'01ba8755-f833-4a8e-a2b4-798ce50de914',percentage:100}]});
await verifyRetired();
console.log('Exact original unused placeholder restored; only the isolated domain edge remains active. No Thali app/database/admin changes.');
