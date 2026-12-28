import Link from "next/link";
import {ArrowUpRight, BriefcaseBusiness, Building2, CarFront, Route} from "lucide-react";

const services = [
  {label: "Transport", href: "/transport", Icon: Route},
  {label: "Business tools", href: "/business", Icon: BriefcaseBusiness},
  {label: "Property Trust", href: "https://propertytrust.gthproglobal.com/", Icon: Building2},
  {label: "Mobility", href: "https://mobility.gthproglobal.com/", Icon: CarFront},
] as const;

export default function ServiceShortcuts({business = false}: {business?: boolean}) {
  return (
    <nav aria-label="Transport and business software"
      className={`mx-auto my-4 grid w-full max-w-6xl grid-cols-2 gap-2 px-3 ${business ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
      {services.map(({label, href, Icon}) => {
        if (business && href === "/business") return null;
        const content = <><Icon size={18} aria-hidden="true"/><span className="min-w-0">{label}</span></>;
        const classes = "gth-btn inline-flex min-h-12 min-w-0 items-center justify-center gap-2 px-2 text-center text-sm font-semibold";
        return href.startsWith("/") ? (
          <Link key={href} href={href} prefetch={false} className={classes}>{content}</Link>
        ) : (
          <a key={href} href={href} className={classes}>
            {content}<ArrowUpRight size={14} aria-hidden="true" className="hidden md:block"/>
          </a>
        );
      })}
    </nav>
  );
}
