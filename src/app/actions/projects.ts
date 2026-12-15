"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRole, ProjectAIBreakdown } from "@/types/database";

const ProjectTypeSchema = z.enum(["website", "mobile_app", "web_app", "other"]);

const FeatureBreakdownItemSchema = z.object({
  feature: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  complexity: z.enum(["Low", "Medium", "High"]),
  estimated_cost_idr: z.number().int().min(0).optional(),
  inclusion_status: z
    .enum(["Termasuk", "Disederhanakan", "Ditunda ke Fase 2"])
    .optional(),
});

const InfrastructurePlanSchema = z.object({
  tier_label: z.string().trim().min(1).max(140),
  monthly_hosting_cost: z.string().trim().min(1).max(140),
  recommended_services: z.array(z.string().trim().min(1).max(100)).max(8),
});

const AIBreakdownSchema = z.object({
  estimated_price_idr: z.number().int().min(300000).max(10000000),
  unfiltered_market_estimate_idr: z.number().int().min(300000).optional(),
  feasibility_status: z
    .enum(["optimal", "adjusted_for_budget", "over_budget_mvp_recommended"])
    .optional(),
  estimated_days: z.number().int().min(1),
  budget_preference: z
    .enum(["hemat_gratis", "standar_bisnis", "maksimal_custom"])
    .optional(),
  infrastructure_plan: InfrastructurePlanSchema.optional(),
  recommended_tech_stack: z.array(z.string().trim().min(1).max(80)).max(12),
  feature_breakdown: z.array(FeatureBreakdownItemSchema).max(20),
  summary: z.string().trim().min(1).max(2000),
  technical_advice: z.string().trim().min(1).max(2000).optional(),
  estimation_source: z
    .enum(["groq-primary", "groq-backup", "gemini", "local-calculator"])
    .optional(),
});

const CreateProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul proyek minimal 3 karakter.")
    .max(140, "Judul proyek maksimal 140 karakter."),
  projectType: ProjectTypeSchema,
  description: z
    .string()
    .trim()
    .min(15, "Deskripsi proyek minimal 15 karakter.")
    .max(6000, "Deskripsi proyek maksimal 6.000 karakter."),
  aiEstimatedPrice: z
    .number()
    .int()
    .min(300000, "Estimasi harga minimal Rp 300.000.")
    .max(10000000, "Estimasi awal paket studio maksimal Rp 10.000.000."),
  aiBreakdown: AIBreakdownSchema.nullable(),
});

const ClientOfferDecisionSchema = z.object({
  projectId: z.string().uuid("ID proyek tidak valid."),
  decision: z.enum(["accept", "cancel"]),
});

const AdminReviewSchema = z.object({
  projectId: z.string().uuid("ID proyek tidak valid."),
  decision: z.enum(["approve", "reject"]),
  finalPrice: z
    .number()
    .int()
    .min(300000, "Harga final minimal Rp 300.000.")
    .max(5000000000)
    .nullable(),
  adminNotes: z.string().trim().max(2000, "Catatan maksimal 2.000 karakter.").optional(),
});

const AdminCompleteSchema = z.object({
  projectId: z.string().uuid("ID proyek tidak valid."),
});

async function requireAuthenticatedProfile(): Promise<
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createClient>>;
      userId: string;
      role: ProfileRole;
    }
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
      error: "Sesi login Anda tidak valid atau telah berakhir. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .schema("public")
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[actions/projects] Query tabel public.profiles gagal:", {
      userId: user.id,
      code: profileError.code,
      message: profileError.message,
      details: profileError.details,
    });
    return {
      ok: false,
      error: "Gagal memverifikasi profil pengguna.",
    };
  }

  if (!profile) {
    const { data: createdProfile, error: createError } = await supabase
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
      })
      .select("id, role")
      .single();

    if (createError || !createdProfile) {
      return {
        ok: false,
        error: "Profil akun belum siap di database.",
      };
    }

    return {
      ok: true,
      supabase,
      userId: user.id,
      role: (createdProfile.role as ProfileRole) ?? "client",
    };
  }

  return {
    ok: true,
    supabase,
    userId: user.id,
    role: profile.role as ProfileRole,
  };
}

export async function createProjectAction(input: {
  title: string;
  projectType: "website" | "mobile_app" | "web_app" | "other";
  description: string;
  aiEstimatedPrice: number;
  aiBreakdown: ProjectAIBreakdown | null;
}): Promise<{ ok: true; projectId: string } | { ok: false; error: string }> {
  const parsed = CreateProjectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pengajuan proyek tidak valid.",
    };
  }

  const auth = await requireAuthenticatedProfile();
  if (!auth.ok) {
    return auth;
  }

  const { data, error } = await auth.supabase
    .from("projects")
    .insert({
      client_id: auth.userId,
      title: parsed.data.title,
      project_type: parsed.data.projectType,
      description: parsed.data.description,
      ai_estimated_price: parsed.data.aiEstimatedPrice,
      ai_breakdown: parsed.data.aiBreakdown,
      status: "pending_review",
      final_price: null,
      admin_notes: null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "Gagal menyimpan pengajuan proyek ke database.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true, projectId: data.id };
}

export async function respondToOfferAction(input: {
  projectId: string;
  decision: "accept" | "cancel";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = ClientOfferDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid.",
    };
  }

  const auth = await requireAuthenticatedProfile();
  if (!auth.ok) {
    return auth;
  }

  const { data: project, error: fetchError } = await auth.supabase
    .from("projects")
    .select("id, client_id, status")
    .eq("id", parsed.data.projectId)
    .eq("client_id", auth.userId)
    .maybeSingle();

  if (fetchError || !project) {
    return {
      ok: false,
      error: "Proyek tidak ditemukan atau Anda tidak memiliki akses.",
    };
  }

  if (parsed.data.decision === "accept") {
    if (project.status !== "approved_waiting_client") {
      return {
        ok: false,
        error: "Hanya proyek dengan penawaran aktif yang dapat disetujui.",
      };
    }

    const { error: updateError } = await auth.supabase
      .from("projects")
      .update({
        status: "in_progress",
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.projectId)
      .eq("client_id", auth.userId);

    if (updateError) {
      return { ok: false, error: "Gagal menyetujui penawaran proyek." };
    }
  } else {
    if (
      project.status !== "approved_waiting_client" &&
      project.status !== "pending_review"
    ) {
      return {
        ok: false,
        error: "Proyek pada tahap ini tidak dapat dibatalkan oleh klien.",
      };
    }

    const { error: updateError } = await auth.supabase
      .from("projects")
      .update({
        status: "rejected",
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.projectId)
      .eq("client_id", auth.userId);

    if (updateError) {
      return { ok: false, error: "Gagal membatalkan pengajuan proyek." };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin");

  return { ok: true };
}

export async function adminReviewProjectAction(input: {
  projectId: string;
  decision: "approve" | "reject";
  finalPrice: number | null;
  adminNotes?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = AdminReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tinjauan tidak valid.",
    };
  }

  if (parsed.data.decision === "approve" && parsed.data.finalPrice === null) {
    return {
      ok: false,
      error: "Nominal harga penawaran final wajib diisi sebelum mengirim penawaran.",
    };
  }

  const auth = await requireAuthenticatedProfile();
  if (!auth.ok) {
    return auth;
  }

  if (auth.role !== "admin") {
    return {
      ok: false,
      error: "Akses ditolak. Tindakan ini khusus untuk Principal / Admin studio.",
    };
  }

  const { data: project, error: fetchError } = await auth.supabase
    .from("projects")
    .select("id, status")
    .eq("id", parsed.data.projectId)
    .maybeSingle();

  if (fetchError || !project) {
    return {
      ok: false,
      error: "Data proyek tidak ditemukan.",
    };
  }

  if (
    project.status !== "pending_review" &&
    project.status !== "approved_waiting_client"
  ) {
    return {
      ok: false,
      error: "Status proyek saat ini tidak dapat ditinjau ulang.",
    };
  }

  const nextStatus =
    parsed.data.decision === "approve" ? "approved_waiting_client" : "rejected";

  const { error: updateError } = await auth.supabase
    .from("projects")
    .update({
      status: nextStatus,
      final_price:
        parsed.data.decision === "approve" ? parsed.data.finalPrice : null,
      admin_notes: parsed.data.adminNotes ? parsed.data.adminNotes : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.projectId);

  if (updateError) {
    return { ok: false, error: "Gagal memperbarui status penawaran proyek." };
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");

  return { ok: true };
}

export async function adminCompleteProjectAction(input: {
  projectId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = AdminCompleteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "ID proyek tidak valid.",
    };
  }

  const auth = await requireAuthenticatedProfile();
  if (!auth.ok) {
    return auth;
  }

  if (auth.role !== "admin") {
    return {
      ok: false,
      error: "Akses ditolak. Tindakan ini khusus untuk Admin studio.",
    };
  }

  const { data: project, error: fetchError } = await auth.supabase
    .from("projects")
    .select("id, status")
    .eq("id", parsed.data.projectId)
    .maybeSingle();

  if (fetchError || !project) {
    return { ok: false, error: "Proyek tidak ditemukan." };
  }

  if (project.status !== "in_progress") {
    return {
      ok: false,
      error: "Hanya proyek yang sedang dikerjakan yang dapat ditandai selesai.",
    };
  }

  const { error: updateError } = await auth.supabase
    .from("projects")
    .update({
      status: "completed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.projectId);

  if (updateError) {
    return { ok: false, error: "Gagal menyelesaikan status proyek." };
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");

  return { ok: true };
}
