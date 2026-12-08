import type { Metadata } from "next";
import FlagshipTransportPage from "@/components/travel/FlagshipTransportPage";

export const metadata: Metadata = {
  title: "Train & Rail Journey Planning | GTH PRO App",
  alternates: { canonical: "/train" },
  robots: { index: false, follow: false },
};

export default function AppTrainPage() {
  return <FlagshipTransportPage mode="train" railOnly/>;
}
