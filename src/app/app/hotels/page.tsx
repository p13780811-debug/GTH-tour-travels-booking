import type { Metadata } from "next";
import HotelWorkspace from "../../hotels/HotelWorkspace";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";

export const metadata: Metadata = { title: "Hotels | GTH PRO App" };
export const dynamic = "force-static";
export default function AppHotels(){return <div className="min-w-0 overflow-x-clip pb-[calc(90px+env(safe-area-inset-bottom))]"><MobileAppHeader/><HotelWorkspace surface="app"/></div>;}
