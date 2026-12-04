// No framework, SDK, private data or user-specific HTML on the static fast path.
import {previewAnonymousPage} from "./cloudflare-preview-public.mjs";
export function selectStaticShell(request,shells,now=Date.now(),env){
 const preview=previewAnonymousPage(request,env);
 if(preview)request=preview;
 if(request.method!=="GET")return null;
 const url=new URL(request.url);
 if(url.hostname==="gthproglobal.com")return null; // existing canonical redirect stays authoritative
 for(const name of ["authorization","cookie","cf-access-jwt-assertion","range","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-action","x-middleware-prefetch"])if(request.headers.has(name))return null;
 const accept=request.headers.get("accept")||"*/*";
 if(!accept.includes("text/html")&&!accept.includes("*/*"))return null;
 const shell=Object.prototype.hasOwnProperty.call(shells,url.pathname)?shells[url.pathname]:null;
 if(!shell||shell.expiresAt!==null&&now>=shell.expiresAt)return null;
 if(url.search){
  const field=url.pathname==="/tickets"?"q":url.pathname==="/tender/assistant"?"tenderId":null;
  if(!field||url.search.length>600||url.searchParams.getAll(field).length!==1||[...url.searchParams.keys()].some(k=>k!==field))return null;
 }
 return shell.path;
}
export function publicSecurityHeaders(response){
 const headers=new Headers(response.headers);
 headers.set("X-Frame-Options","DENY");
 headers.set("X-Content-Type-Options","nosniff");
 headers.set("Referrer-Policy","strict-origin-when-cross-origin");
 headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()");
 headers.set("Strict-Transport-Security","max-age=31536000; includeSubDomains");
 return headers;
}
export async function serveStaticShell(request,assets,shells,report=()=>{},env){
 const path=selectStaticShell(request,shells,Date.now(),env);
 if(!path){
  report(request.headers.has("authorization")||request.headers.has("cookie")?"credentials":Object.hasOwn(shells,new URL(request.url).pathname)?"ineligible":"manifest-missing");
  return null;
 }
 if(!assets){report("binding-missing");return null;}
 try{
  const url=new URL(path,request.url);
  const asset=await assets.fetch(new Request(url));
  if(asset.status!==200||!asset.body){report("asset-"+asset.status);return null;}
  const headers=publicSecurityHeaders(asset);
  if(/^\/mobility(?:\/[a-z0-9-]+)?$/.test(new URL(request.url).pathname))headers.set("Permissions-Policy","camera=(), microphone=(self), geolocation=(), payment=()");
  headers.set("Content-Type","text/html; charset=utf-8");
  headers.set("Cache-Control","private, no-store");
  headers.set("X-GTH-Static-Shell","build");
  const shell=shells[new URL(request.url).pathname];
  headers.set("X-GTH-Shell-Expires",shell.expiresAt===null?"never":String(shell.expiresAt));
  headers.delete("X-Robots-Tag"); // actual page metadata (preview/production) is in the built HTML
  headers.delete("Content-Disposition");
  report("served");
  return new Response(asset.body,{status:200,headers});
 }catch{report("asset-exception");return null;}
}

// Mirror the existing first Next canonical-host redirect on safe read methods.
// Change only the hostname, never resolve an untrusted path as an external URL.
export function canonicalReadRedirect(request){
 if(request.method!=="GET"&&request.method!=="HEAD")return null;
 const target=new URL(request.url);
 if(target.origin!=="https://gthproglobal.com")return null;
 target.hostname="www.gthproglobal.com";
 const headers=publicSecurityHeaders(new Response(null,{status:308,headers:{Location:target.toString(),"Cache-Control":"private, no-store"}}));
 return new Response(null,{status:308,headers});
}
