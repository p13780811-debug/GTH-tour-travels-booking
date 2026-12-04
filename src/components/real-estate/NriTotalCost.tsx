"use client";
import {useState} from "react";
import {estimateNriCost} from "@/lib/real-estate/nri-cost";

const fields = ["Property price", "Stamp duty", "Registration", "Applicable tax (if any)", "Other fees"] as const;
const format = new Intl.NumberFormat("en-IN", {style: "currency", currency: "INR"});

export default function NriTotalCost() {
  const [values, setValues] = useState<readonly string[]>(fields.map(() => ""));
  const [estimate, setEstimate] = useState<ReturnType<typeof estimateNriCost>>();
  return <section className="gth-glass mt-6 rounded-xl p-5" aria-labelledby="nri-cost-title">
    <h2 id="nri-cost-title" className="text-xl font-semibold">Estimate purchase cost in INR</h2>
    <p className="mt-2 text-sm">Use the price and charges from your own quote or official calculation. Enter 0 only if confirmed not applicable. We do not assume tax or stamp duty rates. Figures stay on this page and are not sent with an enquiry.</p>
    <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={event => {event.preventDefault(); setEstimate(estimateNriCost(values));}}>
      {fields.map((label, i) => <label className="text-sm" key={label}>{label} (₹)
        <input type="text" inputMode="decimal" required={i === 0} maxLength={13} value={values[i] ?? ""}
          onChange={event => {const v = event.target.value; setValues(old => old.map((value, j) => i === j ? v : value)); setEstimate(undefined);}}
          className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]"/>
      </label>)}
      <div className="self-end"><button type="submit" className="gth-btn-gold min-h-11 rounded-lg px-4">Calculate entered costs</button></div>
    </form>
    <div className="mt-4" aria-live="polite">{estimate === null ? <p>Enter a property price above zero and valid amounts, without commas and with at most two decimal places.</p> : estimate ? <p><strong>{estimate.omitted ? "Known-cost subtotal" : "Estimated total"}: {format.format(estimate.totalPaise / 100)}</strong>{estimate.omitted ? ` (${estimate.omitted} unentered charge categories excluded)` : " (based only on the amounts you entered)"}.</p> : null}</div>
  </section>;
}
