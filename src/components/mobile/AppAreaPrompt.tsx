"use client";
import {AppAreaTrigger} from "./AppExperienceProvider";
import {APP_QUIET_PILL} from "@/lib/mobile/presentation";
export default function AppAreaPrompt(){return <div className="mx-4 mt-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4"><p className="text-xs leading-5 text-[var(--text-soft)]">Choose a city to check its original supplier experiences. An unavailable local catalogue is never replaced with an unrelated city.</p><AppAreaTrigger className={APP_QUIET_PILL+" mt-3 inline-flex min-h-11 items-center gap-2 px-3 text-xs font-semibold"}/></div>;}
