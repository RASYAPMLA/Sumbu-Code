import { redirect } from "next/navigation";
import { AdminDashboardView } from "@/components/admin-dashboard-view";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import type { Profile, ProjectWithClient } from "@/types/database";

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    console.error("[admin/page] Gagal memverifikasi sesi auth:", {
      name: authError.name,
      message: authError.message,
    });
  }

  if (!user) {
    redirect("/login?auth=required&next=/admin");
  }

  const { data: profileData, error: profileError } = await supabase
    .schema("public")
    .from("profiles")
    .select("id, email, full_name, avatar_url, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[admin/page] Query tabel public.profiles gagal:", {
      userId: user.id,
      code: profileError.code,
      message: profileError.message,
      details: profileError.details,
      hint: profileError.hint,
    });
    redirect("/dashboard");
  }

  if (!profileData) {
    console.error(
      "[admin/page] Baris profil tidak ditemukan di public.profiles untuk user.id:",
      user.id
    );
    redirect("/dashboard");
  }

  const profile = profileData as Profile;

  if (profile.role !== "admin") {
    console.warn(
      "[admin/page] Akses /admin ditolak karena role di public.profiles bukan 'admin':",
      {
        userId: user.id,
        role: profile.role,
      }
    );
    redirect("/dashboard");
  }

  const { data: projectsData, error: projectsError } = await supabase
    .schema("public")
    .from("projects")
    .select("*, profiles(id, email, full_name, avatar_url)")
    .order("created_at", { ascending: false });

  let projects: ProjectWithClient[] =
    (projectsData as ProjectWithClient[] | null) ?? [];

  if (projectsError) {
    console.error(
      "[admin/page] Query projects dengan relasi profiles gagal:",
      {
        code: projectsError.code,
        message: projectsError.message,
        details: projectsError.details,
        hint: projectsError.hint,
      }
    );

    const { data: fallbackProjects, error: fallbackError } = await supabase
      .schema("public")
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });

    if (fallbackError) {
      console.error("[admin/page] Query fallback projects gagal:", {
        code: fallbackError.code,
        message: fallbackError.message,
      });
    } else {
      projects = (fallbackProjects as ProjectWithClient[] | null) ?? [];
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteHeader
        profile={profile}
        userEmail={user.email ?? null}
        context="admin"
      />
      <main>
        <AdminDashboardView projects={projects} />
      </main>
    </div>
  );
}
