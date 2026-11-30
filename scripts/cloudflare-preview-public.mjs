// Access remains the ingress boundary. This helper grants no authorization.
const ORIGIN="https://gth-pro-preview-20261126.p13780811.workers.dev";
const EXACT=new Set(["/","/travel","/hotels","/app/hotels","/transport","/mobility","/destinations","/real-estate","/real-estate/tools","/real-estate/registry","/tender","/stadiums","/tickets","/tickets/sports","/flights","/tours","/activities"]);
export function previewAnonymousPage(request,env,{cacheOnly=false}={}){
 const url=new URL(request.url),path=url.pathname;
 // The app booking shell is private/no-store even on protected preview.
 if(cacheOnly&&path==="/app/hotels")return null;
 if(env?.GTH_CLOUDFLARE_INGRESS!=="1"||env.VERCEL_ENV!=="preview"||url.origin!==ORIGIN||request.method!=="GET"||url.search)return null;
 if(!EXACT.has(path)&&!(path.length<=154&&/^\/(?:mobility|destinations|stadiums)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)))return null;
 const assertion=request.headers.get("cf-access-jwt-assertion"),cookie=request.headers.get("cookie");
 if(!assertion||!cookie||assertion.length>8192||cookie.length>8192)return null;
 const parts=cookie.split(";").map(v=>v.trim()).filter(Boolean);
 if(parts.length!==1||parts[0]!=="CF_Authorization="+assertion)return null;
 for(const name of ["authorization","range","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-action","x-middleware-prefetch","if-none-match","if-modified-since","if-match","if-unmodified-since","if-range"])if(request.headers.has(name))return null;
 const headers=new Headers();
 for(const name of ["accept","accept-language","cache-control","pragma"]){
  const value=request.headers.get(name);if(value!==null)headers.set(name,value);
 }
 return new Request(request.url,{headers});
}

const READ_APIS=new Set(["/api/mobility/cities","/api/mobility/traffic","/api/real-estate/registry-preview","/api/stadiums/concierge"]);
export function previewAnonymousRead(request,env){
 const url=new URL(request.url);
 if(!READ_APIS.has(url.pathname)||url.search.length>600||env?.GTH_CLOUDFLARE_INGRESS!=="1"||env.VERCEL_ENV!=="preview"||url.origin!==ORIGIN||request.method!=="GET")return null;
 const assertion=request.headers.get("cf-access-jwt-assertion"),cookie=request.headers.get("cookie");
 if(!assertion||!cookie||assertion.length>8192||cookie.length>8192)return null;
 const parts=cookie.split(";").map(v=>v.trim()).filter(Boolean);
 if(parts.length!==1||parts[0]!=="CF_Authorization="+assertion)return null;
 for(const name of ["authorization","range","rsc","next-router-state-tree","next-router-prefetch","next-router-segment-prefetch","next-action","x-middleware-prefetch","if-none-match","if-modified-since","if-match","if-unmodified-since","if-range"])if(request.headers.has(name))return null;
 const headers=new Headers();
 for(const name of ["accept","accept-language","cache-control","pragma"]){
  const value=request.headers.get(name);if(value!==null)headers.set(name,value);
 }
 return new Request(url,{headers});
}
