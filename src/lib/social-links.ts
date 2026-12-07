type SocialId = "youtube" | "instagram" | "linkedin" | "facebook";

type OfficialSocialLink = Readonly<{
  id: SocialId;
  label: string;
  title: string;
  href: `https://${string}`;
}>;

/** Owner-confirmed public brand profiles; shared by footer and structured data. */
export const GTH_OFFICIAL_SOCIAL_LINKS = [
  { id: "youtube", label: "YouTube", title: "GTH PRO Global on YouTube", href: "https://www.youtube.com/@GTHPROGlobal" },
  { id: "instagram", label: "Instagram", title: "GTH PRO Global on Instagram", href: "https://www.instagram.com/official.gthpro/" },
  { id: "linkedin", label: "LinkedIn", title: "GTH PRO Global on LinkedIn", href: "https://www.linkedin.com/company/gthproglobal/" },
  { id: "facebook", label: "Facebook", title: "GTH PRO Global on Facebook", href: "https://www.facebook.com/profile.php?id=61595252305427" },
] as const satisfies readonly OfficialSocialLink[];

export const GTH_SAME_AS_URLS: readonly string[] = [...new Set(GTH_OFFICIAL_SOCIAL_LINKS.map(({ href }) => href))];
