export const stages = ["new", "contacted", "assigned", "closed"] as const;
export const billing = ["pending", "paid", "active"] as const;
export const csvFields = [
  "id",
  "created_at",
  "rera_id",
  "project_name",
  "district",
  "locality",
  "budget_range",
  "preferred_unit",
  "buying_timeline",
  "full_name",
  "phone",
  "email",
  "consent_at",
  "source_page",
  "intent_type",
  "status",
] as const;
export type Lead = Record<(typeof csvFields)[number], string | null> & {
  id: string;
};
export type Plan = {
  id: string;
  legal_name: string;
  rera_reference: string;
  plan_tier: string;
  billing_status: string;
  invoice_reference: string | null;
  project_verified: boolean;
  featured_until: string | null;
};
export function csvCell(value: unknown) {
  const clean = String(value ?? "")
    .replace(/[\r\n\t]/g, " ")
    .replaceAll('"', '""');
  return '"' + (/^[\s\uFEFF]*[=+@-]/.test(clean) ? "'" : "") + clean + '"';
}
export function validatePlan(
  body: Record<string, unknown>,
  tier: string,
  now = Date.now(),
) {
  const {
    billing_status,
    project_verified,
    invoice_reference,
    featured_until,
  } = body;
  if (
    !billing.some((item) => item === billing_status) ||
    typeof project_verified !== "boolean" ||
    typeof invoice_reference !== "string" ||
    !/^([a-zA-Z0-9][a-zA-Z0-9./_-]{1,79})?$/.test(invoice_reference) ||
    typeof featured_until !== "string"
  )
    return null;
  if (
    billing_status !== "pending" &&
    (!invoice_reference || tier === "free_claim")
  )
    return null;
  if (
    project_verified &&
    (billing_status !== "active" ||
      !["verified_project", "micro_market_spotlight"].includes(tier))
  )
    return null;
  let expiry = null;
  if (featured_until) {
    if (
      !project_verified ||
      tier !== "micro_market_spotlight" ||
      !/^\d{4}-\d\d-\d\d$/.test(featured_until)
    )
      return null;
    const end = new Date(featured_until + "T18:29:59.999Z");
    if (
      !(end.getTime() > now) ||
      end.toISOString().slice(0, 10) !== featured_until
    )
      return null;
    expiry = end.toISOString();
  }
  return {
    billing_status,
    invoice_reference: invoice_reference || null,
    project_verified,
    featured_until: expiry,
  };
}
