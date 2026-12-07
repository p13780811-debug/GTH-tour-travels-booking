import type {Metadata} from "next";
import HotelWorkspace from "../../../hotels/HotelWorkspace";
import MobileAppHeader from "@/components/mobile/MobileAppHeader";

export const dynamic = "force-dynamic";
export const metadata:Metadata={title:"Hotel directory | GTH PRO App",robots:{index:false,follow:false}};
export default function AppHotelDirectory(){return <div className="min-w-0 overflow-x-clip pb-[calc(90px+env(safe-area-inset-bottom))]"><MobileAppHeader/><HotelWorkspace surface="app" directory/></div>;}
