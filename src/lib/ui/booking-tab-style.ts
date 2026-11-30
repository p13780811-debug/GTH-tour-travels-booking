// Tabs represent selection, not primary booking actions.
// Invert existing foreground/background tokens for the selected tab only.
// The inactive surface uses the existing theme-aware neutral token.
export function bookingTabStyle(selected:boolean):string{
 return "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] "+(selected?"border-[var(--text)] bg-[var(--text)] text-[var(--bg)]":"border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-soft)] hover:border-[var(--gold)]");
}
