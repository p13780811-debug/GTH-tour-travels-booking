import { homeLoanReferral } from "../real-estate/emi";

// Public campaign URLs only. Keep original network attribution and never send buyer input.
export function propertyPartners(surface: "project" | "planning") {
  const campaigns = [
    [
      "Home Loan Eligibility",
      process.env.NEXT_PUBLIC_HOME_LOAN_AFFILIATE_URL,
      "loan",
    ],
    [
      "Stamp Duty / Legal Check",
      process.env.NEXT_PUBLIC_PROPERTY_LEGAL_AFFILIATE_URL,
      "legal",
    ],
    [
      "Home Interiors",
      process.env.NEXT_PUBLIC_HOME_INTERIORS_AFFILIATE_URL,
      "interiors",
    ],
  ] as const;
  return campaigns.flatMap(([label, configured, id]) => {
    const safe = homeLoanReferral(configured);
    if (!safe) return [];
    const link = new URL(safe);
    const tracking = /(^|\.)(cuelinks\.com|clnk\.in)$/i.test(link.hostname)
      ? "subid"
      : "subId1";
    const tags = {
      utm_source: "gthproglobal",
      utm_medium: "affiliate",
      utm_campaign: "real_estate",
      utm_content: surface,
      [tracking]: "gth_" + surface + "_" + id,
    };
    for (const [key, value] of Object.entries(tags))
      if (!link.searchParams.has(key)) link.searchParams.set(key, value);
    return [{ label, href: link.toString() }];
  });
}
