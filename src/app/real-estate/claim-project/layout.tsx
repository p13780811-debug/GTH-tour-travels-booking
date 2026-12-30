import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Project review history | GTH PRO",
  description: "View previous review requests in your account.",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/real-estate/claim-project" },
};
export default function ClaimProjectLayout({children}:{children:React.ReactNode}) {return children;}
