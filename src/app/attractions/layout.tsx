import VisualMarketplace from "@/components/marketplace/VisualMarketplace";
import type {ReactNode} from "react";

/** Preserve each page's existing metadata and content, while enabling cross-category discovery. */
export default function TravelCategoryLayout({children}:{children:ReactNode}){
 return <>{children}<VisualMarketplace page="attractions"/></>;
}
