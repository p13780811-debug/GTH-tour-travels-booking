"use client"
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Building2, BriefcaseBusiness, EllipsisVertical, Globe2, House, Plane, ScrollText, X } from "lucide-react"
import BrandVideo from "@/components/brand/BrandVideo"
import ThemeToggle from "@/components/ThemeToggle"
import styles from "./Listing.module.css"
const propertyTypes = [{label:"Apartments",value:"Apartment"},{label:"Villas",value:"Villa"},{label:"Penthouses",value:"Penthouse"},{label:"Commercial",value:"Commercial"},{label:"Plots / land",value:"Plot"}]
const links = [{href:"/real-estate",label:"Explore"},{href:"/real-estate?listing=buy",label:"Buy"},{href:"/real-estate?listing=rent",label:"Rent"},{href:"/real-estate/saved",label:"Saved & compare"},{href:"/real-estate/tools",label:"Property tools"}]
const platformLinks = [
  {href:"/",label:"GTH PRO home",icon:House},
  {href:"/real-estate",label:"Real Estate",icon:Building2},
  {href:"/real-estate/workspace",label:"Property workspace",icon:BriefcaseBusiness},
  {href:"/real-estate/worldwide",label:"Worldwide property",icon:Globe2},
  {href:"/travel",label:"Travel",icon:Plane},
  {href:"/tender",label:"Tenders",icon:ScrollText},
] as const

// Responsive presentation belongs to this header, not the shared listing stylesheet.
const desktopLink = "inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2.5 text-[var(--text-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--text)] aria-[current=page]:bg-[var(--bg-soft)] aria-[current=page]:text-[var(--text)]"
const platformLink = "flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg border border-transparent px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--text)] aria-[current=location]:border-[var(--gold)] aria-[current=location]:bg-[var(--bg-soft)] aria-[current=location]:text-[var(--text)] min-[1280px]:justify-center"
export default function EstateHeader() {
 const pathname = usePathname()
 const [open,setOpen] = useState(false)
 const toggle = useRef<HTMLButtonElement>(null)
 useEffect(() => { setOpen(false) },[pathname])
 useEffect(() => {
  if (!open) return
  const close = (event:KeyboardEvent) => {
   if(event.key === "Escape") { setOpen(false); toggle.current?.focus() }
  }
  window.addEventListener("keydown",close)
  return () => window.removeEventListener("keydown",close)
 },[open])
 const navigate = (event:MouseEvent<HTMLAnchorElement>,href:string) => {
  if(event.button === 0 && pathname === "/real-estate" && (href === "/real-estate" || href.startsWith("/real-estate?")) && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
   event.preventDefault(); window.history.pushState(null,"",href); window.dispatchEvent(new Event("gth-discovery-filters")); window.dispatchEvent(new Event("gth-search-load"))
  }
 }
 const platformItems = platformLinks.map(({href,label,icon:Icon}) => <Link key={href} href={href} className={platformLink}
   aria-current={href === "/real-estate" ? "location" : undefined}
   onClick={event => {setOpen(false);navigate(event,href)}}>
   <Icon size={15} aria-hidden="true" className={href === "/real-estate" ? "shrink-0 text-[var(--gold)]" : "shrink-0"}/><span>{label}</span>
 </Link>)
 if(pathname==="/real-estate/registry" || pathname?.startsWith("/real-estate/registry/")){
  return <header className="gth-container flex items-center justify-between py-4">
   <Link href="/real-estate/registry" className="font-semibold text-[var(--text)]">GTH PRO · Registry research</Link>
   <ThemeToggle/>
  </header>
 }
 return <header className={`${styles.estateHeader} [&_:where(a,button,summary):focus-visible]:outline-2 [&_:where(a,button,summary):focus-visible]:outline-[var(--gold)] [&_:where(a,button,summary):focus-visible]:outline-offset-2`}><div className={`gth-container ${styles.headerRow} !min-h-[70px] !gap-3 max-sm:!min-h-16 max-sm:!gap-2`}>
  <Link href="/real-estate" onClick={event => navigate(event,"/real-estate")} className={`${styles.brand} min-w-0 !shrink !gap-2.5`} aria-label="GTH PRO Global Real Estate home"><BrandVideo name="logo-motion" label="GTH PRO animated logo" controls={false} className={`${styles.brandLogo} shrink-0 sm:!size-12`}/><span><strong>GTH PRO</strong><small>Global Real Estate</small></span></Link>
  <nav aria-label="Primary real estate navigation" className="hidden items-center gap-1.5 text-[13px] min-[1280px]:flex">{links.map(link => <Link key={link.href} href={link.href} className={desktopLink} onClick={event => navigate(event,link.href)} aria-current={!link.href.includes("?") && pathname === link.href ? "page" : undefined}>{link.label}</Link>)}<PropertyCategoryMenu navigate={navigate}/></nav>
  <div className="flex shrink-0 items-center gap-2 text-[13px] max-sm:gap-1.5"><div className="hidden lg:block"><Link href="/real-estate/post-property" className="gth-btn gth-btn-gold">List property</Link></div><div className="hidden lg:block"><Link href="/real-estate/profile" className={desktopLink}>Account</Link></div><ThemeToggle/><button ref={toggle} type="button" className="gth-btn inline-flex min-h-11 min-w-11 items-center justify-center !px-0 min-[1280px]:!hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="estate-menu" onClick={() => setOpen(value => !value)}>{open ? <X size={20}/> : <EllipsisVertical size={20} aria-hidden="true"/>}</button></div>
 </div>
 <div className={`gth-container hidden pb-2 min-[1280px]:block`}>
   <nav aria-label="GTH PRO platforms" className="gth-glass grid grid-cols-6 gap-1 rounded-[14px] border border-[var(--border)] p-1">
    {platformItems}
   </nav>
 </div>
 {open && <nav id="estate-menu" aria-label="Mobile property menu" className={`gth-container ${styles.mobileMenu} !max-h-[calc(100dvh-70px)] !pb-4 [&>a]:bg-[var(--card)] min-[1280px]:!hidden`}>{[...links,{href:"/real-estate/post-property",label:"List property"},{href:"/real-estate/profile",label:"Your account"}].map(link => <Link key={link.href} href={link.href} onClick={event => { setOpen(false); navigate(event,link.href) }}>{link.label}</Link>)}<PropertyCategoryMenu navigate={navigate} onNavigate={() => setOpen(false)}/>
   <div role="group" aria-label="GTH PRO platforms" className="col-span-full grid grid-cols-2 gap-1 border-t border-[var(--border)] pt-2">{platformItems}</div>
 </nav>}</header>
}


function PropertyCategoryMenu({ navigate, onNavigate }: { navigate: (event:MouseEvent<HTMLAnchorElement>, href:string) => void; onNavigate?: () => void }) {
 const menu = useRef<HTMLDetailsElement>(null)
 const closeOnEscape = (event:ReactKeyboardEvent<HTMLDetailsElement>) => {
  if(event.key !== "Escape" || !menu.current?.open)return
  event.stopPropagation()
  menu.current.open = false
  menu.current.querySelector("summary")?.focus()
 }
 return <details ref={menu} className={styles.categoryMenu} onKeyDown={closeOnEscape}>
  <summary>Property types</summary>
  <nav aria-label="Browse property types" className={styles.categoryPanel}>
   {(["buy", "rent"] as const).map(intent => <div key={intent}>
    <h2>{intent === "buy" ? "Buy property" : "Rent property"}</h2>
    {propertyTypes.map(type => {
     const href = `/real-estate?listing=${intent}&type=${encodeURIComponent(type.value)}`
     return <Link key={type.value} href={href} onClick={event => {
      navigate(event, href)
      if(menu.current) menu.current.open = false
      onNavigate?.()
     }}>{type.label}</Link>
    })}
   </div>)}
  </nav>
 </details>
}
