import { authenticatedStorage } from "@/lib/security/auth";
import { propertyLeadWriter } from "@/lib/real-estate/lead-server";
import { RequestError, requestError } from "@/lib/security/request";

export async function GET(req: Request) {
  try {
    const { user } = await authenticatedStorage(req);
    const params = new URL(req.url).searchParams;
    const claim = params.get("claim") || "";
    const page = params.get("page") || "0";
    if (
      !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(claim) ||
      !/^\d{1,5}$/.test(page)
    )
      throw new RequestError("Invalid claim", 400);
    // Recheck current authorization in the same query as the lead read. Never expose legacy enquiries.
    const start = Number(page) * 25;
    const { data, error } = await propertyLeadWriter()
      .from("property_leads")
      .select(
        "full_name,phone,preferred_unit,budget_range,buying_timeline,property_project_claims!inner(id)",
      )
      .eq("callback_claim_id", claim)
      .eq("property_project_claims.claimant_id", user.id)
      .eq("property_project_claims.status", "approved")
      .eq("property_project_claims.billing_status", "active")
      .eq("property_project_claims.project_verified", true)
      .not("buying_timeline", "is", null)
      .in("status", ["new", "contacted", "assigned"])
      .order("id", { ascending: false })
      .range(start, start + 25)
      .abortSignal(AbortSignal.timeout(5000));
    if (error || !data) throw new RequestError("Callbacks unavailable", 503);
    return Response.json(
      {
        more: data.length > 25,
        rows: data
          .slice(0, 25)
          .map(
            ({
              full_name,
              phone,
              preferred_unit,
              budget_range,
              buying_timeline,
            }) => ({
              full_name,
              phone,
              preferred_unit,
              budget_range,
              buying_timeline,
            }),
          ),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return requestError(error);
  }
}
