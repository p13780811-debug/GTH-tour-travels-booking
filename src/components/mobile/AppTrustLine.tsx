import Link from "next/link";
export default function AppTrustLine({source=false}:{source?:boolean}){return <p className="mt-2 text-xs leading-5 text-[var(--text-soft)]">{source?"Review the original source before acting. ":"The booking provider confirms availability, final total and terms. "}<Link href="/affiliate-disclosure" prefetch={false} className="underline">Booking disclosure</Link></p>;}
