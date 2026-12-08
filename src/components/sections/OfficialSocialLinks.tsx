import { GTH_OFFICIAL_SOCIAL_LINKS } from "@/lib/social-links";

type SocialId = (typeof GTH_OFFICIAL_SOCIAL_LINKS)[number]["id"];

// Brand colors belong to the static logo artwork, not the site theme.
function SocialBrandIcon({ id }: { id: SocialId }) {
  return <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="shrink-0"><use href={`/images/footer-social-brands.svg#${id}`} /></svg>;
}

export default function OfficialSocialLinks() {
  return (
    <nav aria-label="GTH PRO Global official social profiles" className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start bg-transparent! [box-shadow:none]! border-0! backdrop-filter-none! [-webkit-backdrop-filter:none]! transition-none!">
      {GTH_OFFICIAL_SOCIAL_LINKS.map(({ id, label, title, href }) => (
        <a key={id} href={href} target="_blank" rel="noopener noreferrer me"
          aria-label={title} title={title}
          className="group inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border-0! bg-transparent! shadow-none! px-1.5 text-xs font-semibold text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
          <SocialBrandIcon id={id} />
          <span className="group-hover:underline underline-offset-4">{label}</span>
        </a>
      ))}
    </nav>
  );
}
