import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AuthModalButton } from "@/components/auth-dialog";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { GoogleAuthButton, SignOutButton } from "@/components/google-auth-button";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/types/database";

interface SiteHeaderProps {
  profile?: Profile | null;
  userEmail?: string | null;
  context?: "landing" | "dashboard" | "admin";
}

export function SiteHeader({
  profile,
  userEmail,
  context = "landing",
}: SiteHeaderProps) {
  const isLoggedIn = Boolean(profile || userEmail);
  const isAdmin = profile?.role === "admin";
  const displayName =
    profile?.full_name || userEmail?.split("@")[0] || "Akun Klien";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <BrandMark />
            <span className="text-sm font-semibold tracking-tight text-[var(--ink)]">
              Sumbu Kode
            </span>
            <span className="hidden text-xs text-[var(--muted)] md:inline">
              / Rekayasa Perangkat Lunak
            </span>
          </Link>

          {context === "landing" && (
            <nav
              aria-label="Navigasi utama"
              className="hidden items-center gap-6 text-sm text-[var(--muted)] lg:flex"
            >
              <a
                href="#layanan"
                className="transition-colors hover:text-[var(--ink)]"
              >
                Layanan
              </a>
              <a
                href="#untuk-siapa"
                className="transition-colors hover:text-[var(--ink)]"
              >
                Untuk Siapa
              </a>
              <a
                href="#alur-kerja"
                className="transition-colors hover:text-[var(--ink)]"
              >
                Alur Kerja
              </a>
              <a
                href="#studi-kasus"
                className="transition-colors hover:text-[var(--ink)]"
              >
                Studi Kasus
              </a>
              <a
                href="#estimator"
                className="font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
              >
                Hitung Estimasi
              </a>
            </nav>
          )}

          {context !== "landing" && (
            <nav
              aria-label="Navigasi portal"
              className="hidden items-center gap-4 text-sm sm:flex"
            >
              <Link
                href="/dashboard"
                className={`transition-colors ${
                  context === "dashboard"
                    ? "font-semibold text-[var(--ink)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Portal Klien
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`transition-colors ${
                    context === "admin"
                      ? "font-semibold text-[var(--accent)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Panel Admin Studio
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          {!isLoggedIn ? (
            <div className="flex items-center gap-2">
              <AuthModalButton
                label="Masuk Email"
                nextPath="/dashboard"
                variant="outline"
                size="sm"
              />
              <GoogleAuthButton
                label="Masuk dengan Google"
                nextPath="/dashboard"
                size="sm"
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {context === "landing" && (
                <Button asChild size="sm" variant="default">
                  <Link href={isAdmin ? "/admin" : "/dashboard"}>
                    <span>{isAdmin ? "Panel Admin" : "Dashboard Proyek"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
              {context === "dashboard" && isAdmin && (
                <Button asChild size="sm" variant="outline" className="sm:hidden">
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              {context === "admin" && (
                <Button asChild size="sm" variant="outline" className="sm:hidden">
                  <Link href="/dashboard">Klien</Link>
                </Button>
              )}
              <div className="hidden items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 md:flex">
                <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                <span className="max-w-[140px] truncate text-xs font-medium text-[var(--ink)]">
                  {displayName}
                </span>
                {isAdmin && (
                  <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase text-[var(--accent)]">
                    Admin
                  </span>
                )}
              </div>
              <SignOutButton />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
