import type { MediaSelection } from "@/lib/media/mediaFactory";

export default function MediaCredits({selections}:{selections:readonly (MediaSelection|null)[]}) {
 const credits=[...new Map(selections.flatMap(s=>s?.credit?[[s.credit.sha256,s.credit] as const]:[])).values()];
 if(!credits.length)return null;
 return <details className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-xs text-[var(--text-soft)]">
  <summary className="cursor-pointer font-semibold">Photograph credits</summary>
  <ul className="mt-2 space-y-2">{credits.map(p=><li key={p.sha256}><a href={p.sourcePage} target="_blank" rel="noopener noreferrer" className="underline">{p.subject} — {p.author}</a>{" · "}<a href={p.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{p.license}</a>{" · "}{p.modifications}</li>)}</ul>
 </details>;
}
