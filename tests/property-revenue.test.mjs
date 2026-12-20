import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(file, deps = {}) {
  const exports = {};
  const js = ts.transpileModule(readFileSync("src/" + file + ".ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function("exports", "require", js)(exports, (key) => {
    assert.ok(key in deps, key);
    return deps[key];
  });
  return exports;
}
const buyer = load("lib/real-estate/buyer-leads");
const revenue = load("lib/admin/property-revenue");
const validators = load("lib/security/validators");
const request = load("lib/security/request", { "./validators": validators });
const shared = {
  "@/lib/security/validators": validators,
  "@/lib/security/request": request,
  "@/lib/real-estate/buyer-leads": buyer,
  "@/lib/admin/property-revenue": revenue,
  "@/lib/security/rate-limit": { enforceRateLimit: async () => {} },
};
const post = (body, method = "POST") =>
  new Request("https://example.org/real-estate", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const requirement = {
  requirement: true,
  property_id: null,
  full_name: "Test Buyer",
  preferred_unit: "Plot",
  budget_range: "Under ₹50 lakh",
  buying_timeline: "3-6m",
  district: "Thane",
  locality: "Palava",
  source_page: "/real-estate",
  partner_consent: true,
  consent_to_contact: true,
  phone: "9876543210",
  intent_type: "pricing_enquiry",
  request_id: crypto.randomUUID(),
};
test("general buyer requirements use the same private RPC without a placeholder property", async () => {
  const calls = [];
  const route = load("app/api/property/lead/route", {
    ...shared,
    "@/lib/real-estate/lead-server": {
      propertyLeadWriter: () => ({
        rpc: (name, params) => {
          calls.push({ name, params });
          return { abortSignal: async () => ({ data: [{ created: true }] }) };
        },
      }),
    },
  });
  for (const patch of [
    { district: "<script>" },
    { website_check: "spam" },
    { partner_consent: false },
    { buying_timeline: "soon" },
    { source_page: "/admin" },
    { source_page: "/real-estate?phone=123" },
  ])
    assert.equal(
      (await route.POST(post({ ...requirement, ...patch }))).status,
      400,
    );
  const response = await route.POST(post(requirement));
  assert.equal(response.status, 201);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].params.p_property_id, null);
  assert.equal(calls[0].params.p_district, "Thane");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(await response.text(), /9876543210/);
});
test("claim accepts new RERA series and cannot self-activate or choose unsupported tiers", async () => {
  let row;
  const client = {
    from: () => client,
    select: () => client,
    eq: () => client,
    limit: async () => ({ data: [{ id: 7 }] }),
    insert: (value) => {
      row = value;
      return client;
    },
    single: async () => ({ data: { id: 1 } }),
  };
  const route = load("app/api/property-claims/route", {
    ...shared,
    "@/lib/security/auth": {
      authenticatedStorage: async () => ({ client, user: { id: "test" } }),
    },
  });
  const body = {
    rera_reference: "PR1234567890123",
    legal_name: "Test Developer",
    claimant_role: "developer",
    authority_reference: "Test reference",
    authority_attested: true,
    rights_attested: true,
    plan_tier: "micro_market_spotlight",
    billing_status: "active",
    project_verified: true,
  };
  assert.equal(
    (await route.POST(post({ ...body, plan_tier: "unknown" }))).status,
    400,
  );
  assert.equal((await route.POST(post(body))).status, 201);
  assert.equal(row.plan_tier, body.plan_tier);
  assert.equal(row.billing_status, undefined);
  assert.equal(row.project_verified, undefined);
});
test("server rejects lead reads and plan writes without trusted admin role", async () => {
  const route = load("app/api/admin/property-revenue/route", {
    ...shared,
    "@/lib/security/auth": {
      authenticatedStorage: async () => ({
        user: { user_metadata: { role: "admin" } },
      }),
    },
    "@/lib/real-estate/lead-server": {
      propertyLeadWriter: () => assert.fail(),
    },
  });
  assert.equal(
    (await route.GET(new Request("https://example.org/?kind=leads"))).status,
    403,
  );
  assert.equal(
    (await route.PATCH(post({ kind: "plans" }, "PATCH"))).status,
    403,
  );
});
test("featured plan needs an invoice, verification, active billing and valid IST future expiry", () => {
  const valid = {
    billing_status: "active",
    project_verified: true,
    invoice_reference: "Invoice-12",
    featured_until: "2030-03-04",
  };
  const check = (changes, tier = "micro_market_spotlight") =>
    revenue.validatePlan(
      { ...valid, ...changes },
      tier,
      Date.parse("2030-01-01"),
    );
  assert.equal(check({}).featured_until, "2030-03-04T18:29:59.999Z");
  for (const bad of [
    { invoice_reference: "" },
    { project_verified: false },
    { billing_status: "paid" },
    { featured_until: "2029-01-01" },
    { featured_until: "2030-02-31" },
  ])
    assert.equal(check(bad), null);
  for (const tier of ["free_claim", "broker_lead_pack", "verified_project"])
    assert.equal(check({}, tier), null);
  assert.equal(revenue.csvCell(' =2+"a"'), '"\' =2+""a"""');
});

test("buyer tools and project pages keep useful destinations without campaigns", () => {
  const emi = load("lib/real-estate/emi");
  const { propertyPartners } = load("lib/partners/property", {
    "../real-estate/emi": emi,
  });
  const keys = [
    "NEXT_PUBLIC_HOME_LOAN_AFFILIATE_URL",
    "NEXT_PUBLIC_PROPERTY_LEGAL_AFFILIATE_URL",
    "NEXT_PUBLIC_HOME_INTERIORS_AFFILIATE_URL",
  ];
  const previous = keys.map(key => process.env[key]);
  try {
    for (const key of keys) delete process.env[key];
    for (const surface of ["project", "planning"]) {
      const [loan, stamp, interiors] = propertyPartners(surface);
      assert.equal(loan.href, "https://homeloans.hdfc.bank.in/home-loan-eligibility-calculator");
      assert.equal(stamp.href, "https://www.kotak.bank.in/en/personal-banking/loans/home-loan/stamp-duty-calculator.html");
      assert.equal(loan.sponsored || stamp.sponsored, false);
      assert.equal(interiors.sponsored, true);
      assert.equal(interiors.href, "https://linksredirect.com/?cid=338705&source=linkkit&url=https%3A%2F%2Fwww.pepperfry.com%2F");
    }
    process.env[keys[0]] = "javascript:alert(1)";
    process.env[keys[1]] = "https://clnk.in/example?ref=keep";
    process.env[keys[2]] = "https://example.org/interiors?subId1=existing";
    const [loan, stamp, interiors] = propertyPartners("planning");
    assert.equal(loan.sponsored, false);
    assert.equal(new URL(stamp.href).searchParams.get("ref"), "keep");
    assert.equal(new URL(stamp.href).searchParams.get("subid"), "gth_planning_legal");
    assert.equal(new URL(interiors.href).searchParams.get("subId1"), "existing");
    assert.equal(new URL(interiors.href).searchParams.get("utm_content"), "planning");
  } finally {
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
  }
});
