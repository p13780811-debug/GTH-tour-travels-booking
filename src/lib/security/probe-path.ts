// Pure path-only filter: no user-agent discrimination, network, DB or SSR.
const sensitiveSegment=/^(?:\.env(?:[.-][a-z0-9_.-]+)?|\.git|\.svn|\.hg|\.aws|\.ssh|\.npmrc|\.netrc|\.htpasswd|\.htaccess|debug-endpoints|secret-files|source-control|wp-config\.php|phpinfo\.php|server-status|server-info)$/i;
const sensitivePath=/^\/(?:api\/debug(?:\/|$)|_debug(?:\/|$)|actuator\/(?:env|heapdump|configprops)(?:\/|$)|(?:config|credentials|secrets)\.(?:json|ya?ml|ini|php|bak)(?:\/|$))/i;
export function isVulnerabilityProbe(pathname:string):boolean{
 if(pathname.length>4096)return true;
 let path=pathname;
 // Decode boundedly, including double-encoded probes. Leave normal paths alone.
 for(let i=0;i<2;i++){try{const next=decodeURIComponent(path);if(next===path)break;path=next;}catch{return true;}}
 path=path.replace(/\\/g,"/").replace(/\/+/g,"/");
 return sensitivePath.test(path)||path.split("/").some(segment=>sensitiveSegment.test(segment.split(";")[0]));
}
export function probeNotFound(method:string):Response{
 return new Response(method==="HEAD"?null:"Not Found",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});
}
