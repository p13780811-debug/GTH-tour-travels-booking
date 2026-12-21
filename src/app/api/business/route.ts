import {createClient} from "@supabase/supabase-js";
import {authenticatedStorage} from "@/lib/security/auth";
import {readJson,RequestError,requestError} from "@/lib/security/request";
import {cleanEmail} from "@/lib/security/validators";
import {enforceRateLimit} from "@/lib/security/rate-limit";
import {parse,invalid} from "@/lib/business/input";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Vary":"Authorization"};
const fields="id,desk,status,price_inr,invoice,expires_at";
const reply=(data:unknown)=>Response.json(data,{headers});
function verify(error:{code?:string}|null) {
  if(!error)return;
  if(error.code==="P4102")throw new RequestError("Record limit reached. Remove a record or request more space.",409);
  if(error.code==="P4101")throw new RequestError("A plan or request already exists. Refresh the desk.",409);
  if(error.code==="23505")throw new RequestError("This reference has already been used.",409);
  throw new RequestError("Business workspace temporarily unavailable.",503);
}
async function access(req:Request){
  const {user}=await authenticatedStorage(req);
  if(!user.email_confirmed_at||!cleanEmail(user.email))throw new RequestError("Verify your email first.",403);
  await enforceRateLimit(req,"business",user.id);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))
    throw new RequestError("Business workspace unavailable.",503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  return {db,user,admin:user.app_metadata?.role==="admin"};
}
export async function GET(req:Request){
  try{
    const {user,admin,db}=await access(req);
    const params=new URL(req.url).searchParams;
    if([...params.keys()].some(k=>k!=="page")||!/^\d{1,4}$/.test(params.get("page")??"0"))invalid();
    const start=Number(params.get("page"))*30;
    const [items,plans,queue]=await Promise.all([
      db.from("business_entries").select("id,desk,title,place,due,step,amount,currency,units,notes,version")
        .eq("owner_id",user.id).order("due").limit(600),
      db.from("business_orders").select(fields).eq("owner_id",user.id)
        .in("status",["requested","invoiced","paid"]).order("created_at",{ascending:false}),
      admin?db.from("business_orders").select(fields+",email").in("status",["requested","invoiced","paid"])
        .order("created_at",{ascending:false}).order("id").range(start,start+29):{data:[],error:null}
    ]);
    verify(items.error);verify(plans.error);verify(queue.error);
    return reply({entries:items.data,orders:plans.data,admin,queue:queue.data});
  }catch(e){return requestError(e)}
}
export async function POST(req:Request){
  try {
    const {db,user,admin}=await access(req);
    const input=parse(await readJson(req,4096),admin);
    if(input.action==="order"){
      const {error}=await db.from("business_orders").insert({owner_id:user.id,email:user.email,desk:input.desk,price_inr:input.price_inr});
      verify(error);return reply({ok:true});
    }
    if(input.action==="billing"){
      const {status,id,reference}=input;
      const prior=status==="invoiced"?["requested"]:status==="paid"?["invoiced"]:status==="revoked"?["paid"]:["requested","invoiced"];
      const change=status==="invoiced"?{invoice:reference}:status==="paid"?
        {receipt:reference,expires_at:new Date(Date.now()+30*86400000).toISOString()}:{decision_ref:reference};
      const result=await db.from("business_orders").update({status,...change,reviewed_by:user.id,updated_at:new Date().toISOString()})
        .eq("id",id).in("status",prior).select("id").maybeSingle();
      verify(result.error);
      if(!result.data)throw new RequestError("Order changed. Refresh before continuing.",409);
      return reply({ok:true});
    }
    const entries=db.from("business_entries");
    if(input.action==="save"&&!input.previous){
      const {error}=await entries.insert({...input.row,owner_id:user.id});
      verify(error);return reply({ok:true});
    }
    const previous=input.action==="remove"?input:input.previous!;
    const query=input.action==="remove"?entries.delete():
      entries.update({...input.row,version:previous.version+1}).eq("desk",input.row.desk);
    const result=await query.eq("owner_id",user.id).eq("id",previous.id).eq("version",previous.version).select("id").maybeSingle();
    verify(result.error);
    if(!result.data)throw new RequestError("Record changed. Reload before editing.",409);
    return reply({ok:true});
  }catch(e){return requestError(e)}
}
