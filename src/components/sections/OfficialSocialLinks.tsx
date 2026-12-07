import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import { GTH_OFFICIAL_SOCIAL_LINKS } from "@/lib/social-links";

const icons = { youtube: Youtube, instagram: Instagram, linkedin: Linkedin, facebook: Facebook } as const;

export default function OfficialSocialLinks() {
  return (
    <nav aria-label="GTH PRO Global official social profiles" className="mt-5 flex flex-wrap items-center gap-2">
      {GTH_OFFICIAL_SOCIAL_LINKS.map(({ id, label, title, href }) => {
        const Icon = icons[id];
        return (
          <a key={id} href={href} target="_blank" rel="noopener noreferrer me"
            aria-label={title} title={title}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--gold)] hover:text-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
            <Icon size={18} aria-hidden="true" focusable="false" />
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
}
