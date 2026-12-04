/** Budget math only: no assumed tax, fee, rate or availability. */
export function nriCostPaise(value: string): number | null {
  const amount = value.trim();
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(amount)) return null;
  const [rupees, fraction = ""] = amount.split(".");
  return Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
}
export function estimateNriCost(values: readonly string[]): {totalPaise: number; omitted: number} | null {
  const price = nriCostPaise(values[0] ?? "");
  if (!price) return null;
  let totalPaise = price, omitted = 0;
  for (const value of values.slice(1)) {
    if (!value.trim()) { omitted++; continue; }
    const cost = nriCostPaise(value);
    if (cost === null) return null;
    totalPaise += cost;
  }
  return {totalPaise, omitted};
}
