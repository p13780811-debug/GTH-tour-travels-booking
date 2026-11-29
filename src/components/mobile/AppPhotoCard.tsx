import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function AppPhotoCard({
  title, subtitle, href, image, label, wide = false, sizes, illustrative = false,
}: {
  title: string;
  subtitle: string;
  href: string;
  image: string;
  label?: string;
  wide?: boolean;
  sizes?: string;
  illustrative?: boolean;
}) {
  return <Link href={href} prefetch={false} aria-label={label}
    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] transition-colors hover:border-[var(--gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]">
    <div className={"relative overflow-hidden bg-[var(--bg-soft)] " + (wide ? "aspect-[16/9] sm:aspect-[4/3]" : "aspect-[4/3]")}>
      <Image src={image} alt="" fill sizes={sizes ?? (wide ? "(max-width: 767px) 94vw, 480px" : "(max-width: 767px) 47vw, 310px")}
        unoptimized={image.endsWith(".webp")}
        className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
      {illustrative && <span className="absolute bottom-2 left-2 rounded-md bg-[var(--card)] px-2 py-1 text-[10px] text-[var(--text-soft)]">Illustrative</span>}
    </div>
    <div className="flex flex-1 items-start justify-between gap-2 px-3 py-3 sm:px-4 sm:py-4">
      <div className="min-w-0">
        <h3 className="text-base font-bold leading-tight tracking-tight sm:text-xl">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-[var(--text-soft)] sm:text-sm">{subtitle}</p>
      </div>
      <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] sm:size-10">
        <ArrowUpRight size={17} aria-hidden="true" />
      </span>
    </div>
  </Link>;
}
