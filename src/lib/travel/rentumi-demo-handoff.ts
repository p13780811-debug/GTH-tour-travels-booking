/** Demo-only direct property links. No commercial tracking or provider API calls. */
const properties = new Map([
  ["lp655d4960", { base: "https://gryfino.rentumi.pl/rezerwacje/", ref: "GTH-DEMO-GRY-001" }],
  ["lp242d15", { base: "https://swinoujscie.rentumi.pl/rezerwacja/", ref: "GTH-DEMO-SWI-001" }],
]);

type SelectedStay = { checkin?: unknown; checkout?: unknown; adults?: unknown; children?: unknown };

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function count(value: unknown): number | null {
  if (typeof value === "string") {
    if (!/^(0|[1-9]\d{0,8})$/.test(value)) return null;
    value = Number(value);
  }
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/** Only explicit visitor selections; invalid date pairs and guest counts are omitted. */
export function rentumiDemoHref(propertyId: string, stay: SelectedStay = {}): string | null {
  const property = properties.get(propertyId);
  if (!property) return null;
  const url = new URL(property.base);
  if (validDate(stay.checkin) && validDate(stay.checkout) && stay.checkout > stay.checkin) {
    url.searchParams.set("przyjazd", stay.checkin);
    url.searchParams.set("wyjazd", stay.checkout);
  }
  const adults = count(stay.adults);
  const children = stay.children === undefined ? 0 : count(stay.children);
  if (adults !== null && children !== null && (adults > 0 || children > 0)) {
    url.searchParams.set("osoby", String(Math.min(20, Math.min(20, adults) + Math.min(20, children))));
  }
  url.searchParams.set("utm_source", "gthproglobal");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("gth_ref", property.ref);
  return url.toString();
}
