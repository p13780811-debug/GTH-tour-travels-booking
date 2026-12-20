import { propertyPartners } from "@/lib/partners/property";
export default function PropertyPartners({
  surface,
}: {
  surface: "project" | "planning";
}) {
  const links = propertyPartners(surface);
  return (
    <nav aria-label="Property services" className="mt-4 flex flex-wrap gap-2">
      {links.map(({ label, href, sponsored }) => {
        const button = <a
          key={label}
          className="gth-btn inline-flex min-h-11 max-w-full items-center whitespace-normal text-center text-[var(--text)]"
          href={href}
          target="_blank"
          rel={sponsored ? "sponsored noopener noreferrer" : "noopener noreferrer"}
        >
          {label}
        </a>;
        return sponsored && (label === "Home Interiors · Pepperfry" || label === "Home Interiors") ? (
          <span key={label} className="inline-flex min-w-0 flex-wrap items-center gap-2">
            {button}
            <span className="text-xs text-[var(--text-soft)]">Affiliate link</span>
          </span>
        ) : button;
      })}
    </nav>
  );
}
