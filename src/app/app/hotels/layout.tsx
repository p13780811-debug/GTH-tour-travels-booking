import type {ReactNode} from "react";
import AppVerticalPromotionSlot from "@/components/mobile/AppVerticalPromotionSlot";

/** Keep the existing static booking child intact. Its directory sibling has no booking anchor. */
export default function AppHotelsLayout({children}:{children:ReactNode}){
 return <div className="[&:has([data-app-hotel-search])_>_[data-hotel-promotion-slot]]:block [&_[id=hotel-booking-heading]]:scroll-mt-24">
  {children}
  <div data-hotel-promotion-slot className="hidden"><AppVerticalPromotionSlot surface="hotels"/></div>
 </div>;
}
