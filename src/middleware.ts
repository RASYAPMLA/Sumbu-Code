import { type NextRequest } from "next/server";
import {
  createSupabaseMiddlewareContext,
  redirectWithCookies,
} from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabase, user, authError, supabaseResponse } =
    await createSupabaseMiddlewareContext(request);

  const pathname = request.nextUrl.pathname;
  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAdminRoute = pathname.startsWith("/admin");

  if ((isDashboardRoute || isAdminRoute) && (!user || authError)) {
    if (authError && authError.name !== "AuthSessionMissingError") {
      console.error("[middleware] Gagal memverifikasi sesi auth:", {
        pathname,
        name: authError.name,
        message: authError.message,
      });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("auth", "required");
    loginUrl.searchParams.set("next", pathname);
    return redirectWithCookies(loginUrl, supabaseResponse);
  }

  if (isAdminRoute && user) {
    const { data: profile, error: profileError } = await supabase
      .schema("public")
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("[middleware] Query tabel public.profiles gagal:", {
        userId: user.id,
        code: profileError.code,
        message: profileError.message,
        details: profileError.details,
        hint: profileError.hint,
      });
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.searchParams.delete("next");
      return redirectWithCookies(dashboardUrl, supabaseResponse);
    }

    if (!profile) {
      console.error(
        "[middleware] Baris profil tidak ditemukan di public.profiles untuk user.id:",
        user.id
      );
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.searchParams.delete("next");
      return redirectWithCookies(dashboardUrl, supabaseResponse);
    }

    if (profile.role !== "admin") {
      console.warn(
        "[middleware] Akses /admin ditolak karena role bukan 'admin':",
        {
          userId: user.id,
          role: profile.role,
        }
      );
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.searchParams.delete("next");
      return redirectWithCookies(dashboardUrl, supabaseResponse);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
