import { destinations } from "@/data/destinations";
import { destinationGeography } from "./geography";

/** A reviewed guide is independent of the optional supplier catalogue record. */
export function reviewedDestinationGuide(slug: string, country: string) {
  const guide = destinations.find(item => item.slug === slug);
  if (!guide) return null;
  const geography = destinationGeography(slug);
  if (country && geography.country !== country) return null;
  return { ...guide, ...geography };
}
