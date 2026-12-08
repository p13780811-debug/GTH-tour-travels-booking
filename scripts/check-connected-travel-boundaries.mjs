import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

// Durable policy, independent of PR numbers, branch names and historical blobs.
// Supplier behavior is exercised by the existing security, link and browser tests.
// Privileged, deployment, core routing and theme changes require separate review.
const exact=new Set([
 "src/app/globals.css","src/app/layout.tsx","src/components/LayoutWrapper.tsx",
 "middleware.ts","src/middleware.ts","next.config.ts","vercel.json",
 "src/lib/travel/hotel-whitelabel.ts","src/lib/travel/hotel-routing.ts",
 "src/lib/travel/partner-search.ts","src/lib/travel/nuitee-read-budget.ts",
 "src/lib/flights/fare-search.ts","scripts/release-policy.mjs",
 "src/lib/travel/direct-property-marketplace.ts"
]);
const prefixes=[
 ".github/workflows/","supabase/","src/lib/security/","src/lib/router/",
 "src/app/hotels/direct/","src/app/api/hotels/partner/direct-checkout/",
 "src/app/api/admin/","src/app/api/auth/","scripts/cloudflare-"
];
export function isProtectedPath(path){
 return exact.has(path)||prefixes.some(prefix=>path.startsWith(prefix))||
  /(?:^|\/)\.env(?:\.|$)/i.test(path)||/^wrangler(?:\.|$)/i.test(path);
}
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:16*1024*1024});
const shaPattern=/^[0-9a-f]{40}$/;
function verifiedBase(){
 if(process.env.GITHUB_EVENT_NAME==="pull_request"){
  if(process.env.GITHUB_BASE_REF!=="main"||!process.env.GITHUB_EVENT_PATH)
   throw Error("Missing trusted pull request base metadata");
  const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,"utf8"));
  const base=event.pull_request?.base?.sha,head=event.pull_request?.head?.sha;
  if(!shaPattern.test(base??"")||!shaPattern.test(head??"")||event.pull_request?.base?.ref!=="main")
   throw Error("Invalid pull request base/head");
  git("merge-base","--is-ancestor",head,"HEAD");
  return base;
 }
 // Local and legacy push invocations use the common ancestor, never an old release.
 // Missing history fails closed; checkout must fetch origin/main.
 return git("merge-base","HEAD","origin/main").trim();
}
export function runBoundaryGuard(label="Connected Travel"){
 const base=verifiedBase();
 if(!shaPattern.test(base))throw Error("Invalid comparison base");
 git("merge-base","--is-ancestor",base,"HEAD");
 const changed=new Set([
  git("diff","--no-renames","--name-only","-z",base,"HEAD","--"),
  git("diff","--no-renames","--name-only","-z","HEAD","--"),
  git("diff","--cached","--no-renames","--name-only","-z","HEAD","--"),
  git("ls-files","--others","--exclude-standard","-z")
 ].flatMap(output=>output.split("\0").filter(Boolean)));
 const violations=[...changed].filter(isProtectedPath).sort();
 if(violations.length)throw Error(label+" protected paths changed:\n"+violations.join("\n"));
 console.log("PASS: "+label+" permanent core boundaries; "+changed.size+" changed paths checked against "+base);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runBoundaryGuard();
