import { propertyPartners } from "@/lib/partners/property";
export default function PropertyPartners({
  surface,
}: {
  surface: "project" | "planning";
}) {
  const links = propertyPartners(surface);
  const sponsoredLinks = links.filter(({ sponsored }) => sponsored);
  return (
    <nav aria-label="Property services" className="mt-4">
      <div className="flex flex-wrap gap-2">
        {links.map(({ label, href, sponsored }) => (
          <a
            key={label}
            className="gth-btn inline-flex min-h-11 max-w-full items-center whitespace-normal text-center text-[var(--text)]"
            href={href}
            target="_blank"
            rel={sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"}
          >
            {label}
          </a>
        ))}
      </div>
      {sponsoredLinks.length > 0 && (
        <p className="mt-2 text-sm text-[var(--text-soft)]">
          {sponsoredLinks.length === 1 && sponsoredLinks[0].label === "Home Interiors · Pepperfry"
            ? "GTH PRO may earn a commission from eligible Pepperfry purchases."
            : "GTH PRO may earn a commission from eligible purchases through affiliate links in this section."}
        </p>
      )}
    </nav>
  );
}
