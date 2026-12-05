import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  alternates: { canonical: "/transport" },
  title: "Worldwide Transport Booking Console | GTH PRO",
  description: "Explore trains, buses, ferries, transfers and rail passes, then check availability with the connected booking partner.",
};

export default function TransportPage() {
  return <FlagshipTransportPage mode="train" title="Book your next journey." enableComparison/>;
}
