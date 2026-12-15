"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { setAuthNextCookie, translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { Button, type ButtonProps } from "@/components/ui/button";

interface GoogleAuthButtonProps {
  label?: string;
  nextPath?: string;
  onBeforeRedirect?: () => void;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

export function GoogleAuthButton({
  label = "Masuk dengan Google",
  nextPath = "/dashboard",
  onBeforeRedirect,
  variant = "default",
  size = "default",
  className,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      if (onBeforeRedirect) {
        onBeforeRedirect();
      }
      setAuthNextCookie(nextPath);

      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
        setLoading(false);
      }
    } catch {
      setErrorMsg("Terjadi kendala saat menghubungkan ke layanan login Google.");
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-stretch">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleLogin}
        disabled={loading}
        className={className}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
          >
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.98h5.27c-.45 2.38-2.46 3.92-5.27 3.92a6.06 6.06 0 0 1 0-12.12c1.51 0 2.86.56 3.91 1.48l2.24-2.24A9.22 9.22 0 0 0 12.18 2.8a9.2 9.2 0 1 0 0 18.4c5.31 0 8.82-3.73 8.82-8.98 0-.6-.06-1.08-.15-1.12Z"
            />
          </svg>
        )}
        <span>{loading ? "Menghubungkan..." : label}</span>
      </Button>
      {errorMsg && (
        <p className="mt-1.5 text-xs text-[var(--danger)]">{errorMsg}</p>
      )}
    </div>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignOut = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleSignOut}
      disabled={loading}
      className={className}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut className="h-3.5 w-3.5" />
      )}
      <span>Keluar</span>
    </Button>
  );
}
