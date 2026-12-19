"use client"

import { Sun, Moon } from "lucide-react"
import { useEffect, useState } from "react"

export default function ThemeToggle({syncOnly=false}:{syncOnly?:boolean}={}) {

    const [dark, setDark] = useState(true)

    useEffect(() => {

        let saved: string | null = null
        try {
            saved = localStorage.getItem("theme-mode")
        } catch {
            // A blocked storage getter must not abort hydration.
        }

        const isDark =
            saved !== "day"

        setDark(isDark)

        document.documentElement.classList.toggle(
            "dark",
            isDark
        )

    }, [])

    const toggleTheme = () => {

        const next = !dark

        setDark(next)

        document.documentElement.classList.toggle(
            "dark",
            next
        )

        try {
            localStorage.setItem("theme-mode", next ? "night" : "day")
        } catch {
            // Keep the selection in memory when persistence is unavailable.
        }
    }

    // A route without a visible theme button can still use the existing saved mode.
    if (syncOnly) return null

    return (

        <button
            onClick={toggleTheme}
            aria-label={dark ? "Switch to day theme" : "Switch to night theme"}
            type="button"
            className="
            gth-glass
            flex items-center justify-center
            h-11 w-11 rounded-full
            "
        >

            {dark
                ? <Sun size={18} />
                : <Moon size={18} />
            }

        </button>
    )
}