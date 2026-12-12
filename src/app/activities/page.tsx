import type { Metadata } from "next";
import TourLanding from "@/components/tours/TourLanding";

export const metadata: Metadata = {
  alternates: { canonical: "/activities" },
  title: "Activities & Experiences | GTH PRO Travel",
  description: "Find things to do on your next trip, from cultural experiences and outdoor adventures to local activities, sightseeing and memorable days out worldwide.", openGraph: { title: "Activities & Experiences | GTH PRO Travel", description: "Find things to do on your next trip, from cultural experiences and outdoor adventures to local activities, sightseeing and memorable days out worldwide." },
};

// Activities has its own route identity and experience categories.
export default function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string,unknown>>;
}) {
  return <TourLanding searchParams={searchParams} basePath="/activities" />;
}
