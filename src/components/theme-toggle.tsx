"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === "light" ? "Aktifkan tema Obsidian Dark" : "Aktifkan tema Warm Alabaster"
      }
      title={
        theme === "light" ? "Mode Obsidian Dark" : "Mode Warm Alabaster"
      }
      className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {theme === "light" ? (
        <>
          <Moon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Obsidian</span>
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Alabaster</span>
        </>
      )}
    </button>
  );
}
