import { authenticatedStorage } from "@/lib/security/auth";
import { readJson, RequestError, requestError } from "@/lib/security/request";
import { propertyLeadWriter } from "@/lib/real-estate/lead-server";
import { BUDGET_CHOICES } from "@/lib/real-estate/buyer-leads";
import { csvFields, stages, validatePlan } from "@/lib/admin/property-revenue";
const headers = { "Cache-Control": "private, no-store" };
async function admin(req: Request) {
  const { user } = await authenticatedStorage(req);
  if (user.app_metadata?.role !== "admin")
    throw new RequestError("Administrator access required", 403);
  return user.id;
}
export async function GET(req: Request) {
  try {
    await admin(req);
    const params = new URL(req.url).searchParams;
    const page = params.get("page") || "0",
      district = params.get("district")?.trim(),
      budget = params.get("budget_band"),
      status = params.get("status"),
      kind = params.get("kind");
    if (
      !/^\d{1,5}$/.test(page) ||
      (district && !/^[\p{L}\p{M}0-9 .'-]{2,80}$/u.test(district)) ||
      (budget && !BUDGET_CHOICES.some((b) => b === budget)) ||
      (status && !stages.some((s) => s === status)) ||
      !["plans", "leads"].includes(kind || "")
    )
      throw new RequestError("Check filters", 400);
    const db = propertyLeadWriter();
    const start = Number(page) * 50;
    const query =
      kind === "plans"
        ? db
            .from("property_project_claims")
            .select(
              "id,legal_name,rera_reference,plan_tier,billing_status,invoice_reference,project_verified,featured_until",
            )
            .eq("status", "approved")
            .neq("plan_tier", "free_claim")
        : db
            .from("property_leads")
            .select(csvFields.join(","))
            .not("buying_timeline", "is", null);
    if (kind === "leads") {
      if (district) query.ilike("district", district);
      if (status) query.eq("status", status);
      if (budget) query.eq("budget_range", budget);
    } else if (params.get("active") === "1")
      query.eq("billing_status", "active");
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 50)
      .abortSignal(AbortSignal.timeout(8000));
    if (error || !data)
      throw new RequestError("Revenue records unavailable", 503);
    return Response.json(
      { rows: data.slice(0, 50), more: data.length > 50 },
      { headers },
    );
  } catch (e) {
    return requestError(e);
  }
}
export async function PATCH(req: Request) {
  try {
    const reviewer = await admin(req);
    const body = await readJson(req, 2048);
    const db = propertyLeadWriter();
    if (
      body.kind === "leads" &&
      Number.isSafeInteger(body.id) &&
      Number(body.id) > 0 &&
      stages.some((s) => s === body.status) &&
      typeof body.expected === "string" &&
      body.expected.length <= 25
    ) {
      const result = await db
        .from("property_leads")
        .update({ status: body.status })
        .eq("id", body.id)
        .eq("status", body.expected)
        .not("buying_timeline", "is", null)
        .select("id")
        .maybeSingle();
      if (!result.data || result.error)
        throw new RequestError("Refresh to see the latest status.", 409);
    } else if (
      body.kind === "plans" &&
      typeof body.id === "string" &&
      /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(body.id)
    ) {
      const claim = await db
        .from("property_project_claims")
        .select("plan_tier,billing_status")
        .eq("id", body.id)
        .neq("claimant_id", reviewer)
        .eq("status", "approved")
        .maybeSingle();
      if (!claim.data || claim.error)
        throw new RequestError("Independent approval required", 403);
      const update = validatePlan(body, claim.data.plan_tier);
      if (
        !update ||
        (update.billing_status === "active" &&
          claim.data.billing_status === "pending")
      )
        throw new RequestError(
          "Record payment before activation and check the tier and dates.",
          400,
        );
      const result = await db
        .from("property_project_claims")
        .update(update)
        .eq("id", body.id)
        .eq("status", "approved")
        .eq("billing_status", claim.data.billing_status)
        .neq("claimant_id", reviewer)
        .select("id")
        .maybeSingle();
      if (!result.data || result.error)
        throw new RequestError(
          "Check the current plan and verified project contact.",
          409,
        );
    } else throw new RequestError("Invalid update", 400);
    return Response.json({ ok: true }, { headers });
  } catch (e) {
    return requestError(e);
  }
}
