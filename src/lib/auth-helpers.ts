export const AUTH_NEXT_COOKIE = "sk_auth_next";

export function sanitizeRedirectPath(rawNext: string | null | undefined): string {
  if (!rawNext) return "/dashboard";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}

export function setAuthNextCookie(nextPath: string): void {
  if (typeof document === "undefined") return;
  const safePath = sanitizeRedirectPath(nextPath);
  document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(
    safePath
  )}; Path=/; Max-Age=600; SameSite=Lax`;
}

export function translateAuthError(
  rawError: string | null | undefined,
  rawDescription?: string | null
): string {
  const combined = `${rawError ?? ""} ${rawDescription ?? ""}`.toLowerCase();

  if (!combined.trim()) {
    return "Autentikasi gagal atau dibatalkan. Silakan coba masuk kembali.";
  }
  if (combined.includes("access_denied") || combined.includes("cancel")) {
    return "Akses login dibatalkan sebelum proses otorisasi selesai.";
  }
  if (
    combined.includes("invalid login credentials") ||
    combined.includes("invalid_credentials")
  ) {
    return "Email atau kata sandi tidak sesuai. Periksa kembali data Anda.";
  }
  if (combined.includes("email not confirmed")) {
    return "Email Anda belum dikonfirmasi. Cek kotak masuk email Anda untuk tautan aktivasi.";
  }
  if (
    combined.includes("user already registered") ||
    combined.includes("already registered") ||
    combined.includes("email_exists")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan kata sandi atau akun Google.";
  }
  if (
    combined.includes("password should be at least") ||
    combined.includes("weak_password")
  ) {
    return "Kata sandi terlalu pendek. Gunakan minimal 6 karakter.";
  }
  if (combined.includes("invalid email") || combined.includes("unable to validate email")) {
    return "Format alamat email tidak valid.";
  }
  if (combined.includes("rate limit") || combined.includes("too many requests")) {
    return "Terlalu banyak percobaan login dalam waktu singkat. Tunggu beberapa saat lalu coba lagi.";
  }
  if (
    combined.includes("redirect_uri_mismatch") ||
    combined.includes("redirect") ||
    combined.includes("bad_oauth")
  ) {
    return "Konfigurasi URL redirect OAuth belum sesuai di dashboard Supabase. Pastikan URL callback terdaftar.";
  }
  if (combined.includes("provider is not enabled")) {
    return "Provider login Google belum diaktifkan di pengaturan Authentication Supabase.";
  }
  if (combined.includes("otp_expired") || combined.includes("expired")) {
    return "Tautan verifikasi sudah kedaluwarsa. Silakan ulangi proses masuk atau pendaftaran.";
  }
  if (combined.includes("missing_code")) {
    return "Kode otorisasi tidak ditemukan pada respons callback.";
  }

  return "Autentikasi tidak dapat diselesaikan. Silakan coba masuk kembali dengan Google atau Email.";
}
