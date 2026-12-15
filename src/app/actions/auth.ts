"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/auth-helpers";
import type { ProfileRole } from "@/types/database";

export async function syncProfileAndResolveRedirectAction(
  rawNextPath?: string
): Promise<
  | { ok: true; redirectTo: string; role: ProfileRole }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      error: "Sesi autentikasi tidak ditemukan. Silakan masuk kembali.",
    };
  }

  let role: ProfileRole = "client";

  const { data: existingProfile, error: profileReadError } = await supabase
    .schema("public")
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileReadError) {
    console.error("[actions/auth] Gagal query public.profiles:", {
      userId: user.id,
      code: profileReadError.code,
      message: profileReadError.message,
      details: profileReadError.details,
    });
  }

  if (existingProfile) {
    role = (existingProfile.role as ProfileRole) ?? "client";
  } else if (!profileReadError) {
    const { error: insertError } = await supabase
      .schema("public")
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email ?? null,
        full_name:
          (user.user_metadata?.full_name as string | undefined) ??
          (user.user_metadata?.name as string | undefined) ??
          null,
        avatar_url:
          (user.user_metadata?.avatar_url as string | undefined) ??
          (user.user_metadata?.picture as string | undefined) ??
          null,
        role: "client",
      });

    if (insertError) {
      console.error("[actions/auth] Gagal insert profil baru:", {
        userId: user.id,
        code: insertError.code,
        message: insertError.message,
      });
      // If DB trigger created the profile concurrently, re-read its role.
      const { data: fallbackProfile } = await supabase
        .schema("public")
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (fallbackProfile?.role) {
        role = fallbackProfile.role as ProfileRole;
      }
    }
  }

  const safeNext = sanitizeRedirectPath(rawNextPath);
  const redirectTo =
    role === "admin" && (safeNext === "/dashboard" || safeNext === "/admin")
      ? "/admin"
      : safeNext;

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true, redirectTo, role };
}
