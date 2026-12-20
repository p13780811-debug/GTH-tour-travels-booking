import { propertyPartners } from "@/lib/partners/property";
export default function PropertyPartners({
  surface,
}: {
  surface: "project" | "planning";
}) {
  const links = propertyPartners(surface);
  if (!links.length) return null;
  return (
    <nav aria-label="Property services" className="mt-4 flex flex-wrap gap-2">
      {links.map(({ label, href }) => (
        <a
          key={label}
          className="gth-btn inline-flex min-h-11 items-center text-[var(--text)]"
          href={href}
          target="_blank"
          rel="sponsored noopener noreferrer"
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
