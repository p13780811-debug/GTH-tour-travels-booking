export type PhotoCredit = {
  subject: string; sourcePage: string; author: string; licenseUrl: string; license: string; modifications: string;
};

export default function PhotoCredits({ photos }: { photos: readonly (PhotoCredit | null | undefined)[] }) {
  const unique = new Map<string, PhotoCredit>();
  for (const photo of photos) if (photo) unique.set(photo.sourcePage, photo);
  if (!unique.size) return null;
  return <details data-photo-credits className="mt-4 text-sm text-[var(--text-soft)]">
    <summary className="w-fit cursor-pointer py-2 underline underline-offset-4">Photo credits</summary>
    <ul className="space-y-2 pb-3">{Array.from(unique.values(), p =>
      <li key={p.sourcePage} data-credit-source={p.sourcePage}>
        <strong>{p.subject}</strong>{" · "}<a className="underline" href={p.sourcePage} rel="noopener noreferrer" target="_blank">{p.author}</a>
        {" · "}<a className="underline" href={p.licenseUrl} rel="noopener noreferrer" target="_blank">{p.license}</a>{" · "}{p.modifications}
      </li>)}</ul>
  </details>;
}
