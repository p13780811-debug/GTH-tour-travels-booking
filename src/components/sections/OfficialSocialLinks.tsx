import { GTH_OFFICIAL_SOCIAL_LINKS } from "@/lib/social-links";

type SocialId = (typeof GTH_OFFICIAL_SOCIAL_LINKS)[number]["id"];

// Brand artwork is self-contained; footer surfaces and text use site theme tokens.
function SocialBrandIcon({ id }: { id: SocialId }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": true as const, focusable: "false" as const, className: "shrink-0" };
  switch (id) {
    case "youtube":
      return <svg {...common}><path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z"/><path fill="#FFFFFF" d="m9.6 15.6 6.3-3.6-6.3-3.6Z"/></svg>;
    case "instagram":
      return <svg {...common} fill="none" stroke="#E1306C" strokeWidth="2.2"><rect x="2.3" y="2.3" width="19.4" height="19.4" rx="5.4"/><circle cx="12" cy="12" r="4.4"/><circle cx="17.8" cy="6.2" r="1.2" fill="#E1306C" stroke="none"/></svg>;
    case "linkedin":
      return <svg {...common}><rect width="24" height="24" rx="2.5" fill="#0A66C2"/><path fill="#FFFFFF" d="M5.1 8.5h3.2v11H5.1zm1.6-5a1.85 1.85 0 1 0 0 3.7 1.85 1.85 0 0 0 0-3.7ZM10.6 8.5h3.1V10h.1a3.4 3.4 0 0 1 3-1.7c3.3 0 3.9 2.2 3.9 5v6.2h-3.2V14c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8v5.6h-3.1z"/></svg>;
    case "facebook":
      return <svg {...common}><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#FFFFFF" d="M13.9 24v-9.3H17l.5-3.6h-3.6V8.8c0-1 .3-1.7 1.8-1.7h1.9V3.9c-.3 0-1.5-.1-2.8-.1-2.8 0-4.7 1.7-4.7 4.8v2.5H7v3.6h3.1V24z"/></svg>;
  }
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
