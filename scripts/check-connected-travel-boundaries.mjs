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
// Only this owner-authorized, secondary-only renewal job is in the hotel scope.
// Its executable contract is checked independently of the PR/head. Do not grant
// a blanket workflow exemption; a change to privileges, triggers, runner, or
// commands requires review of this contract. No application/deploy job is allowed.
const secondaryRenewalPath=".github/workflows/gth-secondary-hotel-catalog.yml";
const secondaryRenewalContract="name: GTH Secondary Hotel Catalog Renewal\non:\n  schedule:\n    - cron: '0 2 * * 1'\n  workflow_dispatch:\n    inputs:\n      apply:\n        description: 'Write verified hotel metadata to the secondary catalog'\n        type: boolean\n        default: false\n      city_limit:\n        description: 'Number of priority hubs to process (1–18)'\n        type: string\n        required: true\n        default: '18'\npermissions:\n  contents: read\nconcurrency:\n  group: gth-secondary-hotel-catalog-renewal\n  cancel-in-progress: false\njobs:\n  renew:\n    if: github.repository == 'p13780811-debug/GTH-tour-travels-booking' && github.ref == 'refs/heads/main'\n    runs-on: ubuntu-latest\n    timeout-minutes: 50\n    env:\n      CITY_LIMIT: ${{ github.event_name == 'schedule' && '18' || inputs.city_limit }}\n    steps:\n      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683\n        with:\n          persist-credentials: false\n      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020\n        with:\n          node-version: '22'\n      - name: Offline plan and guard tests\n        run: |\n          node --test tests/secondary-hotel-renewal.test.mjs\n          node scripts/renew-secondary-hotel-catalog.mjs --city-limit \"$CITY_LIMIT\"\n      - name: Approved secondary metadata refresh\n        if: github.event_name == 'schedule' || inputs.apply == true\n        env:\n          GTH_NUITEE_CONTENT_ONLY_APPROVED: ${{ vars.GTH_NUITEE_CONTENT_ONLY_APPROVED }}\n          GTH_SECONDARY_SUPABASE_URL: https://tywrjpivrwvrkugwfera.supabase.co\n          GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.GTH_SECONDARY_SUPABASE_SERVICE_ROLE_KEY }}\n          NUITEE_PRODUCTION_API_KEY: ${{ secrets.NUITEE_PRODUCTION_API_KEY }}\n        run: node scripts/renew-secondary-hotel-catalog.mjs --apply --city-limit \"$CITY_LIMIT\"";
const normalizeWorkflow=source=>source.replace(/\r\n/g,"\n").split("\n").map(line=>line.replace(/[ \t]+$/g,"")).join("\n").trimEnd();
export function isAuthorizedSecondaryRenewal(path,source){
 if(path!==secondaryRenewalPath||typeof source!=="string")return false;
 return normalizeWorkflow(source)===secondaryRenewalContract;
}
function authorizedWorkflowChange(path){
 if(path!==secondaryRenewalPath)return false;
 try{return isAuthorizedSecondaryRenewal(path,readFileSync(path,"utf8"));}catch{return false;}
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
 const violations=[...changed].filter(path=>isProtectedPath(path)&&!authorizedWorkflowChange(path)).sort();
 if(violations.length)throw Error(label+" protected paths changed:\n"+violations.join("\n"));
 console.log("PASS: "+label+" permanent core boundaries; "+changed.size+" changed paths checked against "+base);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runBoundaryGuard();
