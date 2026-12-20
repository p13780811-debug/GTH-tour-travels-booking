import { propertyPartners } from "@/lib/partners/property";
export default function PropertyPartners({
  surface,
}: {
  surface: "project" | "planning";
}) {
  const links = propertyPartners(surface);
  return (
    <nav aria-label="Property services" className="mt-4 flex flex-wrap gap-2">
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
    </nav>
  );
}
