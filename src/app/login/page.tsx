import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AuthPanel } from "@/components/auth-panel";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { sanitizeRedirectPath, translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/server";

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const nextPath = sanitizeRedirectPath(
    typeof params.next === "string" ? params.next : null
  );

  if (user) {
    const { data: profile, error: profileError } = await supabase
      .schema("public")
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("[login/page] Query tabel public.profiles gagal:", {
        userId: user.id,
        code: profileError.code,
        message: profileError.message,
      });
    }

    if (profile?.role === "admin" && (nextPath === "/dashboard" || nextPath === "/admin")) {
      redirect("/admin");
    }
    redirect(nextPath);
  }

  const authStatus = typeof params.auth === "string" ? params.auth : undefined;
  const rawErrorMsg =
    typeof params.error_message === "string" ? params.error_message : undefined;
  const rawOAuthError =
    typeof params.error === "string" ? params.error : undefined;

  const initialError =
    authStatus === "error" || rawOAuthError
      ? rawErrorMsg || translateAuthError(rawOAuthError)
      : null;

  const initialNotice =
    authStatus === "required"
      ? "Silakan masuk terlebih dahulu untuk membuka portal proyek Anda."
      : null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda Sumbu Kode</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-8">
          <div className="mb-6 border-b border-[var(--border)] pb-5">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--muted)]">
                Autentikasi Portal
              </span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Masuk ke{" "}
              <span className="font-serif text-[1.1em] font-normal italic">
                Sumbu Kode
              </span>
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
              Ajukan spesifikasi proyek, tinjau penawaran harga resmi, dan
              pantau progres pengerjaan dalam satu tempat.
            </p>
          </div>

          <AuthPanel
            nextPath={nextPath}
            initialError={initialError}
            initialNotice={initialNotice}
          />
        </div>
      </main>
    </div>
  );
}
