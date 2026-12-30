import { authenticatedStorage } from "@/lib/security/auth";
import { RequestError, requestError } from "@/lib/security/request";
export async function GET(req: Request) {
  try {
    const { client, user } = await authenticatedStorage(req);
    const { data, error } = await client.from("property_project_claims")
      .select("id,project_id,rera_reference,claimant_role,legal_name,organization_name,status,created_at,reviewed_at")
      .eq("claimant_id", user.id).order("created_at", { ascending: false }).limit(30);
    if (error) throw new RequestError("Claim history unavailable", 503);
    return Response.json(data || [], { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return requestError(error); }
}

export async function POST(){
 return Response.json({error:"Registry research is read-only."},{status:410,headers:{"Cache-Control":"private, no-store"}})
}
