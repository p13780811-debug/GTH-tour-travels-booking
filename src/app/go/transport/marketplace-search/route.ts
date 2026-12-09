import {connectedGroundPlan,type GroundMode} from "@/lib/travel/connected-transport-search";
export const dynamic="force-dynamic";
export function GET(request:Request){
 const p=new URL(request.url).searchParams,keys=["mode","from","to","date","people"];
 const valid=[...p.keys()].every(k=>keys.includes(k)&&p.getAll(k).length===1)&&keys.every(k=>p.has(k))&&p.toString().length<=1200;
 const plan=valid?connectedGroundPlan({mode:p.get("mode") as GroundMode,from:p.get("from")!,to:p.get("to")!,date:p.get("date")!,people:p.get("people")!}):null;
 return new Response(null,{status:303,headers:{Location:plan?.target??"/transport?view=marketplace&search=unsupported","Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"}});
}
