"use client"
import PropertyPartners from "./PropertyPartners"
import { useId, useState } from "react"
import { Calculator } from "lucide-react"
import { calculateEmi } from "@/lib/real-estate/emi"
const money = (value: number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(value)
export default function HomeLoanCalculator() {
  const [amount, setAmount] = useState(5000000), [years, setYears] = useState(20), [rate, setRate] = useState(8.5), id = useId()
  const estimate = calculateEmi(amount,years,rate)
  return <section className={"mt-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 text-[var(--text)] [&_h2]:my-2 [&_h2]:text-xl [&_h2]:font-semibold [&_label]:mt-4 [&_label]:flex [&_label]:items-center [&_label]:justify-between [&_label]:gap-3 [&_label]:text-xs [&_output]:font-semibold [&_input[type=range]]:my-3 [&_input[type=range]]:min-h-7 [&_input[type=range]]:w-full [&_input[type=range]]:accent-[var(--gold)]"} aria-labelledby={`${id}-title`}><Calculator size={23} className="gold-text" /><p className={`${"text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]"} mt-3`}>PLAN THE NUMBERS</p><h2 id={`${id}-title`}>Home Loan &amp; Affordability Options</h2><p className={"text-xs leading-6 text-[var(--text-muted)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"}>An illustration using the amount, tenure and rate you choose. Your inputs stay on this device.</p>
    <label htmlFor={`${id}-amount`}>Loan amount<output>{money(amount)}</output></label><input id={`${id}-amount`} aria-label="Loan amount" type="range" min={100000} max={100000000} step={100000} value={amount} onChange={event => setAmount(Number(event.target.value))} aria-valuetext={money(amount)} />
    <label htmlFor={`${id}-years`}>Tenure<output>{years} years</output></label><input id={`${id}-years`} aria-label="Loan tenure" type="range" min={1} max={30} value={years} onChange={event => setYears(Number(event.target.value))} aria-valuetext={`${years} years`} />
    <label htmlFor={`${id}-rate`}>Annual interest rate<output>{rate.toFixed(2)}%</output></label><input id={`${id}-rate`} aria-label="Annual interest rate" type="range" min={0} max={20} step={0.05} value={rate} onChange={event => setRate(Number(event.target.value))} aria-valuetext={`${rate.toFixed(2)} percent`} />
    {estimate && <div className={"my-4 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-4 [&>span]:text-xs [&>span]:text-[var(--text-muted)] [&>strong]:mt-1 [&>strong]:block [&>strong]:text-2xl [&>strong]:font-semibold [&>strong]:text-[var(--gold)] [&_dl]:mt-3 [&_dl]:grid [&_dl]:gap-2 [&_dl]:text-xs [&_dl>div]:flex [&_dl>div]:justify-between [&_dl>div]:gap-3 [&_dt]:text-[var(--text-muted)]"} aria-live="polite"><span>Illustrative monthly repayment</span><strong>{money(estimate.monthly)}</strong><dl><div><dt>Total interest</dt><dd>{money(estimate.interest)}</dd></div><div><dt>Total repayment</dt><dd>{money(estimate.total)}</dd></div></dl></div>}
    <p className={"text-xs leading-6 text-[var(--text-muted)] [&_strong]:font-semibold [&_strong]:text-[var(--text)]"}>This is not a lender quote or a credit approval. It assumes a fixed rate and excludes fees, insurance and taxes.</p>
    <PropertyPartners surface="project" />
  </section>
}
