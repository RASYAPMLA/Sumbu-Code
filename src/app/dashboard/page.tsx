import { redirect } from "next/navigation";
import { ClientDashboardView } from "@/components/client-dashboard-view";
import { SiteHeader } from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Project } from "@/types/database";

interface DashboardPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?auth=required&next=/dashboard");
  }

  let { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profileData) {
    const { data: inserted } = await supabase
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
      .select("*")
      .maybeSingle();
    profileData = inserted;
  }

  const profile = (profileData as Profile | null) ?? null;

  const { data: projectsData } = await supabase
    .from("projects")
    .select("*")
    .eq("client_id", user.id)
    .order("created_at", { ascending: false });

  const projects = (projectsData as Project[] | null) ?? [];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteHeader
        profile={profile}
        userEmail={user.email ?? null}
        context="dashboard"
      />
      <main>
        <ClientDashboardView
          profile={profile}
          userEmail={user.email ?? ""}
          projects={projects}
          initialDraftFlag={params.draft === "1"}
          initialSubmittedFlag={params.submitted === "1"}
        />
      </main>
    </div>
  );
}
