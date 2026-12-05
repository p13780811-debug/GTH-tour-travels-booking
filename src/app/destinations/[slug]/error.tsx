"use client";

import Link from "next/link";

/** Do not reveal database or framework error details to visitors. */
export default function DestinationDetailError({reset}:{reset:()=>void}){
 return <main className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-[var(--text)]">
  <h1 className="text-2xl font-bold">Destination temporarily unavailable</h1>
  <p role="status" className="text-[var(--text-soft)]">We could not load this destination right now. Please try again, or browse other destinations.</p>
  <div className="flex flex-wrap gap-3">
   <button type="button" onClick={reset} className="gth-btn inline-flex min-h-11 items-center rounded-xl px-4">Try again</button>
   <Link href="/destinations" className="gth-btn-gold inline-flex min-h-11 items-center rounded-xl px-4">Browse destinations</Link>
  </div>
 </main>;
}
