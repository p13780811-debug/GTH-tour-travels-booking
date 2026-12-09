import {connectedGroundPlan,readGroundIntent,retainedGroundHref} from "@/lib/travel/connected-transport-search";
export const dynamic="force-dynamic";
export function GET(request:Request){
 const input=readGroundIntent(new URL(request.url).searchParams);
 const plan=input?connectedGroundPlan(input):null;
 return new Response(null,{status:303,headers:{Location:plan?.target??retainedGroundHref(input),"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"}});
}
