"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Loader2,
  Plus,
  XCircle,
} from "lucide-react";
import { respondToOfferAction } from "@/app/actions/projects";
import { ProjectEstimator } from "@/components/project-estimator";
import { ProjectScopeSheet } from "@/components/project-scope-sheet";
import { ProjectStatusBadge } from "@/components/project-status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DRAFT_STORAGE_KEY,
  PROJECT_TYPE_LABELS,
  formatDateID,
  formatIDR,
} from "@/lib/utils";
import type { Profile, Project } from "@/types/database";

interface ClientDashboardViewProps {
  profile: Profile | null;
  userEmail: string;
  projects: Project[];
  initialDraftFlag?: boolean;
  initialSubmittedFlag?: boolean;
}

export function ClientDashboardView({
  profile,
  userEmail,
  projects,
  initialDraftFlag = false,
  initialSubmittedFlag = false,
}: ClientDashboardViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>(
    initialDraftFlag ? "new" : "list"
  );
  const [expandedId, setExpandedId] = useState<string | null>(
    projects[0]?.id ?? null
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(
    initialSubmittedFlag
      ? "Pengajuan proyek berhasil disimpan. Tim studio akan meninjau spesifikasi Anda."
      : null
  );
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        setActiveTab("new");
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleOfferDecision = (
    projectId: string,
    decision: "accept" | "cancel"
  ) => {
    setActionError(null);
    setActionSuccess(null);
    setPendingProjectId(projectId);

    startTransition(async () => {
      const result = await respondToOfferAction({ projectId, decision });
      setPendingProjectId(null);

      if (!result.ok) {
        setActionError(result.error);
        return;
      }

      setActionSuccess(
        decision === "accept"
          ? "Penawaran disetujui. Status proyek kini aktif dalam pengerjaan."
          : "Pengajuan proyek telah dibatalkan."
      );
      router.refresh();
    });
  };

  const activeOfferCount = projects.filter(
    (p) => p.status === "approved_waiting_client"
  ).length;
  const inProgressCount = projects.filter(
    (p) => p.status === "in_progress"
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header Portal Klien */}
      <div className="flex flex-col justify-between gap-6 border-b border-[var(--border)] pb-8 md:flex-row md:items-end">
        <div>
          <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            Portal Klien · Sumbu Kode
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
            Halo, {profile?.full_name || userEmail.split("@")[0]}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Pantau status penawaran resmi, setujui lingkup kerja, atau ajukan
            proyek baru ke tim engineer kami.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-[var(--muted)]">Total Pengajuan</p>
            <p className="font-mono-tabular text-xl font-semibold text-[var(--ink)]">
              {projects.length}
            </p>
          </div>
          <div className="h-8 w-[1px] bg-[var(--border)]" />
          <div>
            <p className="text-xs text-[var(--muted)]">Menunggu Konfirmasi</p>
            <p className="font-mono-tabular text-xl font-semibold text-[var(--accent)]">
              {activeOfferCount}
            </p>
          </div>
          <div className="h-8 w-[1px] bg-[var(--border)]" />
          <div>
            <p className="text-xs text-[var(--muted)]">Sedang Berjalan</p>
            <p className="font-mono-tabular text-xl font-semibold text-[var(--ink)]">
              {inProgressCount}
            </p>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="mt-6 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-xs text-[var(--danger)]">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="mt-6 rounded-md border border-[var(--success-border)] bg-[var(--success-soft)] px-4 py-3 text-xs text-[var(--success)]">
          {actionSuccess}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <TabsList>
            <TabsTrigger value="list" className="gap-2">
              <FolderKanban className="h-3.5 w-3.5" />
              <span>Daftar Proyek ({projects.length})</span>
            </TabsTrigger>
            <TabsTrigger value="new" className="gap-2">
              <Plus className="h-3.5 w-3.5" />
              <span>Ajukan Proyek Baru</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="list" className="mt-6">
          {projects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center">
              <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--muted)]">
                Belum Ada Pengajuan
              </p>
              <h2 className="mt-2 text-lg font-semibold text-[var(--ink)]">
                Anda belum memiliki proyek terdaftar
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                Mulai dengan menyusun rincian kebutuhan di tab Ajukan Proyek
                Baru untuk mendapatkan estimasi awal dan penawaran resmi.
              </p>
              <Button
                type="button"
                className="mt-6"
                onClick={() => setActiveTab("new")}
              >
                <Plus className="h-4 w-4" />
                <span>Buat Pengajuan Proyek Pertama</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {projects.map((project) => {
                const isExpanded = expandedId === project.id;
                const isMutatingThis =
                  isPending && pendingProjectId === project.id;

                return (
                  <article
                    key={project.id}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                  >
                    {/* Header Ringkas */}
                    <div className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <ProjectStatusBadge status={project.status} />
                          <span className="font-mono-tabular text-xs text-[var(--muted)]">
                            {PROJECT_TYPE_LABELS[project.project_type]}
                          </span>
                          <span className="text-xs text-[var(--muted)]">·</span>
                          <span className="font-mono-tabular text-xs text-[var(--muted)]">
                            Diajukan {formatDateID(project.created_at)}
                          </span>
                        </div>
                        <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
                          {project.title}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 md:text-right">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">
                            {project.final_price
                              ? "Harga Penawaran Final"
                              : "Estimasi Awal"}
                          </p>
                          <p className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                            {formatIDR(
                              project.final_price ?? project.ai_estimated_price
                            )}
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : project.id)
                          }
                        >
                          <span>
                            {isExpanded ? "Tutup Detail" : "Lihat Rincian"}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Kartu Penawaran Resmi Admin */}
                    {project.status === "approved_waiting_client" && (
                      <div className="mx-6 mb-6 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                          <div className="space-y-2">
                            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
                              Penawaran Resmi Studio Siap Disetujui
                            </p>
                            <div className="flex flex-wrap items-baseline gap-3">
                              <span className="text-sm text-[var(--muted)]">
                                Biaya Final Disepakati:
                              </span>
                              <span className="font-mono-tabular text-2xl font-semibold text-[var(--ink)]">
                                {formatIDR(project.final_price)}
                              </span>
                            </div>
                            {project.admin_notes && (
                              <div className="mt-2 rounded border border-[var(--border)] bg-[var(--surface)] p-3.5 text-sm leading-relaxed text-[var(--ink)]">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                                  Catatan Principal Engineer
                                </p>
                                <p className="mt-1 whitespace-pre-line">
                                  {project.admin_notes}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col lg:shrink-0">
                            <Button
                              type="button"
                              size="lg"
                              disabled={isMutatingThis}
                              onClick={() =>
                                handleOfferDecision(project.id, "accept")
                              }
                            >
                              {isMutatingThis ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                              <span>Setuju &amp; Mulai Pengerjaan (Deal)</span>
                            </Button>

                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={isMutatingThis}
                              onClick={() =>
                                handleOfferDecision(project.id, "cancel")
                              }
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Batalkan Pengajuan</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Catatan Admin untuk status in_progress / completed / rejected */}
                    {project.status !== "approved_waiting_client" &&
                      project.admin_notes && (
                        <div className="mx-6 mb-5 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs leading-relaxed text-[var(--ink)]">
                          <span className="font-semibold text-[var(--muted)]">
                            Catatan Studio:{" "}
                          </span>
                          <span className="whitespace-pre-line">
                            {project.admin_notes}
                          </span>
                        </div>
                      )}

                    {/* Detail Deskripsi & Scope Sheet */}
                    {isExpanded && (
                      <div className="space-y-6 border-t border-[var(--border)] bg-[var(--surface-subtle)]/50 p-6">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Deskripsi Kebutuhan Anda
                          </p>
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--ink)]">
                            {project.description}
                          </p>
                        </div>

                        {project.ai_breakdown && (
                          <ProjectScopeSheet
                            title={project.title}
                            projectType={project.project_type}
                            estimation={project.ai_breakdown}
                            referenceCode={`PRJ-${project.id.slice(0, 6).toUpperCase()}`}
                          />
                        )}

                        {project.status === "pending_review" && (
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isMutatingThis}
                              onClick={() =>
                                handleOfferDecision(project.id, "cancel")
                              }
                            >
                              {isMutatingThis ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              <span>Batalkan Pengajuan Ini</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="new" className="mt-6">
          <ProjectEstimator
            isAuthenticated={true}
            mode="dashboard"
            onProjectCreated={() => setActiveTab("list")}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
