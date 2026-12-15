"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { syncProfileAndResolveRedirectAction } from "@/app/actions/auth";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { setAuthNextCookie, translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";

interface AuthPanelProps {
  nextPath?: string;
  initialError?: string | null;
  initialNotice?: string | null;
  onBeforeRedirect?: () => void;
  onAuthSuccess?: () => void;
  defaultTab?: "login" | "register";
}

export function AuthPanel({
  nextPath = "/dashboard",
  initialError = null,
  initialNotice = null,
  onBeforeRedirect,
  onAuthSuccess,
  defaultTab = "login",
}: AuthPanelProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [infoMsg, setInfoMsg] = useState<string | null>(initialNotice);

  const handleSignInWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const email = loginEmail.trim();
    if (!email || !loginPassword) {
      setErrorMsg("Masukkan alamat email dan kata sandi Anda.");
      return;
    }

    setLoading(true);
    try {
      onBeforeRedirect?.();
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: loginPassword,
      });

      if (error || !data.session) {
        setErrorMsg(
          translateAuthError(error?.message, error?.code)
        );
        setLoading(false);
        return;
      }

      const resolved = await syncProfileAndResolveRedirectAction(nextPath);
      const target = resolved.ok ? resolved.redirectTo : nextPath;

      onAuthSuccess?.();
      router.push(target);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kendala jaringan saat mencoba masuk.");
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const fullName = regName.trim();
    const email = regEmail.trim();

    if (fullName.length < 2) {
      setErrorMsg("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (!email || !email.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      onBeforeRedirect?.();
      setAuthNextCookie(nextPath);

      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password: regPassword,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
        setLoading(false);
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMsg(
          "Email ini sudah terdaftar. Silakan pindah ke tab Masuk atau gunakan tombol Google."
        );
        setLoading(false);
        return;
      }

      if (data.session && data.user) {
        const resolved = await syncProfileAndResolveRedirectAction(nextPath);
        const target = resolved.ok ? resolved.redirectTo : nextPath;
        onAuthSuccess?.();
        router.push(target);
        router.refresh();
        return;
      }

      setInfoMsg(
        "Akun berhasil dibuat. Periksa kotak masuk atau folder spam email Anda untuk membuka tautan konfirmasi sebelum masuk."
      );
      setLoginEmail(email);
      setRegPassword("");
      setRegConfirm("");
      setLoading(false);
    } catch {
      setErrorMsg("Gagal menyelesaikan pendaftaran. Silakan coba beberapa saat lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {errorMsg && (
        <div className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--danger)]">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]">
          {infoMsg}
        </div>
      )}

      {/* Jalur Utama: Google OAuth */}
      <div className="space-y-2">
        <GoogleAuthButton
          label="Masuk dengan Google"
          nextPath={nextPath}
          onBeforeRedirect={onBeforeRedirect}
          size="lg"
          className="w-full"
        />
      </div>

      <div className="relative flex items-center py-1">
        <Separator className="flex-1" />
        <span className="px-3 font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--muted)]">
          atau gunakan email
        </span>
        <Separator className="flex-1" />
      </div>

      {/* Jalur Cadangan: Email & Password */}
      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as "login" | "register");
          setErrorMsg(null);
          setInfoMsg(null);
        }}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Masuk Email</TabsTrigger>
          <TabsTrigger value="register">Daftar Akun Baru</TabsTrigger>
        </TabsList>

        <TabsContent value="login" className="mt-4">
          <form onSubmit={handleSignInWithPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="auth-login-email">Alamat Email</Label>
              <Input
                id="auth-login-email"
                type="email"
                autoComplete="email"
                placeholder="nama@perusahaan.co.id"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="auth-login-password">Kata Sandi</Label>
              <div className="relative">
                <Input
                  id="auth-login-password"
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={loading}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {showLoginPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="w-full border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]"
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{loading ? "Memverifikasi..." : "Masuk ke Portal"}</span>
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="register" className="mt-4">
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="auth-reg-name">Nama Lengkap</Label>
              <Input
                id="auth-reg-name"
                type="text"
                autoComplete="name"
                placeholder="Nama pemilik usaha / PIC"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="auth-reg-email">Alamat Email</Label>
              <Input
                id="auth-reg-email"
                type="email"
                autoComplete="email"
                placeholder="nama@perusahaan.co.id"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="auth-reg-password">Kata Sandi</Label>
                <div className="relative">
                  <Input
                    id="auth-reg-password"
                    type={showRegPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    disabled={loading}
                    className="pr-9"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan kata sandi"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-reg-confirm">Konfirmasi Sandi</Label>
                <Input
                  id="auth-reg-confirm"
                  type={showRegPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="w-full border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]"
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{loading ? "Mendaftarkan..." : "Buat Akun Klien"}</span>
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
