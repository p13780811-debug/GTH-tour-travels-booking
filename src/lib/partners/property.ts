import { homeLoanReferral } from "../real-estate/emi";

// Direct calculators are independent resources, not paid placements.
const defaults = {
  loan: {
    label: "Home Loan Eligibility · HDFC Bank",
    href: "https://homeloans.hdfc.bank.in/home-loan-eligibility-calculator",
    sponsored: false,
  },
  legal: {
    label: "Stamp Duty Calculator · Kotak",
    href: "https://www.kotak.bank.in/en/personal-banking/loans/home-loan/stamp-duty-calculator.html",
    sponsored: false,
  },
  interiors: {
    label: "Home Interiors · Pepperfry",
    href: "https://linksredirect.com/?cid=338705&source=linkkit&url=https%3A%2F%2Fwww.pepperfry.com%2F",
    sponsored: true,
  },
};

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
  return campaigns.map(([label, configured, id]) => {
    const safe = homeLoanReferral(configured);
    if (!safe) return defaults[id];
    const link = new URL(safe);
    // LinkKit already encodes the destination and publisher attribution.
    if (link.hostname === "linksredirect.com")
      return { label, href: safe, sponsored: true };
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
    return { label, href: link.toString(), sponsored: true };
  });
}
