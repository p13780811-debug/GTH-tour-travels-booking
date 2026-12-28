import Link from "next/link";
import {ArrowUpRight, BriefcaseBusiness, Building2, CarFront, Route} from "lucide-react";

const services = [
  {label: "Transport", href: "/transport", Icon: Route},
  {label: "Business tools", href: "/business", Icon: BriefcaseBusiness},
  {label: "Property Trust", href: "https://propertytrust.gthproglobal.com/", Icon: Building2},
  {label: "Mobility", href: "https://mobility.gthproglobal.com/", Icon: CarFront},
] as const;

export function SoftwareMenu() {
  return <>
    <button type="button" popoverTarget="gth-software" className="gth-btn inline-flex min-h-10 shrink-0 items-center justify-center gap-1 text-xs">
      Software
    </button>
    <div popover="auto" id="gth-software" className="fixed inset-0 m-auto h-fit w-80 max-w-[92vw] rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-[var(--text)] shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <strong>Business software</strong>
        <button type="button" popoverTarget="gth-software" popoverTargetAction="hide" className="min-h-11 px-2 text-sm underline">Close</button>
      </div>
      <div className="grid gap-2">
        {services.slice(1).map(({href,label,Icon})=>(
          <a key={href} href={href} className="gth-btn inline-flex min-h-12 items-center gap-3">
            <Icon size={18} aria-hidden="true"/>{label}
          </a>
        ))}
      </div>
    </div>
  </>;
}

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
