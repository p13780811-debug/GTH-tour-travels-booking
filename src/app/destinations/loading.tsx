/** Lightweight segment fallback: never render a second page or search form while streaming. */
export default function Loading(){
 return <div aria-busy="true" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
  <p role="status" aria-live="polite" className="text-sm text-[var(--text-soft)]">Loading destination view…</p>
 </div>;
}
