import {redirect} from "next/navigation";

/** Preserve the earlier app entry without creating another Home or booking engine. */
export default function AppTravel(){redirect("/app");}
