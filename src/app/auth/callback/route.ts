import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import {
  AUTH_NEXT_COOKIE,
  sanitizeRedirectPath,
  translateAuthError,
} from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/server";

function buildErrorRedirect(
  origin: string,
  reasonMessage: string
): NextResponse {
  const url = new URL("/login", origin);
  url.searchParams.set("auth", "error");
  url.searchParams.set("error_message", reasonMessage);
  const response = NextResponse.redirect(url);
  response.cookies.delete(AUTH_NEXT_COOKIE);
  return response;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type") as EmailOtpType | null;
  const oauthError = searchParams.get("error");
  const oauthErrorDesc = searchParams.get("error_description");

  if (oauthError) {
    return buildErrorRedirect(
      origin,
      translateAuthError(oauthError, oauthErrorDesc)
    );
  }

  const cookieStore = await cookies();
  const rawNext =
    searchParams.get("next") ?? cookieStore.get(AUTH_NEXT_COOKIE)?.value ?? null;
  let decodedNext: string | null = rawNext;
  if (rawNext) {
    try {
      decodedNext = decodeURIComponent(rawNext);
    } catch {
      decodedNext = null;
    }
  }
  const nextPath = sanitizeRedirectPath(decodedNext);

  const supabase = await createClient();
  let authenticatedUser = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return buildErrorRedirect(
        origin,
        translateAuthError(error.message, error.code)
      );
    }
    authenticatedUser = data.user;
  } else if (tokenHash && otpType) {
    const { data, error } = await supabase.auth.verifyOtp({
      type: otpType,
      token_hash: tokenHash,
    });
    if (error) {
      return buildErrorRedirect(
        origin,
        translateAuthError(error.message, error.code)
      );
    }
    authenticatedUser = data.user;
  } else {
    return buildErrorRedirect(origin, translateAuthError("missing_code"));
  }

  let destination = nextPath;

  if (authenticatedUser) {
    try {
      const { data: existingProfile, error: profileReadError } = await supabase
        .schema("public")
        .from("profiles")
        .select("id, role")
        .eq("id", authenticatedUser.id)
        .maybeSingle();

      if (profileReadError) {
        console.error("[auth/callback] Gagal query public.profiles:", {
          userId: authenticatedUser.id,
          code: profileReadError.code,
          message: profileReadError.message,
          details: profileReadError.details,
        });
      }

      let role = existingProfile?.role as string | undefined;

      if (!existingProfile && !profileReadError) {
        const { error: insertError } = await supabase
          .schema("public")
          .from("profiles")
          .insert({
            id: authenticatedUser.id,
            email: authenticatedUser.email ?? null,
            full_name:
              (authenticatedUser.user_metadata?.full_name as
                | string
                | undefined) ??
              (authenticatedUser.user_metadata?.name as string | undefined) ??
              null,
            avatar_url:
              (authenticatedUser.user_metadata?.avatar_url as
                | string
                | undefined) ??
              (authenticatedUser.user_metadata?.picture as
                | string
                | undefined) ??
              null,
            role: "client",
          });

        if (insertError) {
          console.error("[auth/callback] Insert profil baru gagal:", {
            userId: authenticatedUser.id,
            code: insertError.code,
            message: insertError.message,
          });
          const { data: retryProfile } = await supabase
            .schema("public")
            .from("profiles")
            .select("role")
            .eq("id", authenticatedUser.id)
            .maybeSingle();
          role = retryProfile?.role;
        } else {
          role = "client";
        }
      }

      if (role === "admin" && (nextPath === "/dashboard" || nextPath === "/admin")) {
        destination = "/admin";
      }
    } catch (err) {
      console.error("[auth/callback] Error tak terduga saat sinkronisasi profil:", err);
    }
  }

  const response = NextResponse.redirect(`${origin}${destination}`);
  response.cookies.delete(AUTH_NEXT_COOKIE);
  return response;
}
