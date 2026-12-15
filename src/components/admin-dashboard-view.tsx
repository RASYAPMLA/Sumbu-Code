"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import {
  adminCompleteProjectAction,
  adminReviewProjectAction,
} from "@/app/actions/projects";
import { ProjectScopeSheet } from "@/components/project-scope-sheet";
import { ProjectStatusBadge } from "@/components/project-status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  PROJECT_TYPE_LABELS,
  formatDateID,
  formatIDR,
} from "@/lib/utils";
import type { ProjectStatus, ProjectWithClient } from "@/types/database";

interface AdminDashboardViewProps {
  projects: ProjectWithClient[];
}

type FilterOption = "all" | ProjectStatus;

const FILTER_OPTIONS: { value: FilterOption; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending_review", label: "Perlu Tinjauan" },
  { value: "approved_waiting_client", label: "Penawaran Terkirim" },
  { value: "in_progress", label: "Berjalan" },
  { value: "completed", label: "Selesai" },
  { value: "rejected", label: "Ditolak" },
];

export function AdminDashboardView({ projects }: AdminDashboardViewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterOption>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    projects[0]?.id ?? null
  );
  const [finalPriceInput, setFinalPriceInput] = useState<string>("");
  const [adminNotesInput, setAdminNotesInput] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredProjects = useMemo(() => {
    if (filter === "all") return projects;
    return projects.filter((p) => p.status === filter);
  }, [projects, filter]);

  const selectedProject = useMemo(() => {
    return (
      filteredProjects.find((p) => p.id === selectedId) ??
      filteredProjects[0] ??
      null
    );
  }, [filteredProjects, selectedId]);

  useEffect(() => {
    if (!selectedProject) return;
    setFinalPriceInput(
      String(selectedProject.final_price ?? selectedProject.ai_estimated_price)
    );
    setAdminNotesInput(selectedProject.admin_notes ?? "");
    setErrorMsg(null);
  }, [selectedProject]);

  const metrics = useMemo(() => {
    const pendingCount = projects.filter(
      (p) => p.status === "pending_review"
    ).length;
    const activeOfferCount = projects.filter(
      (p) => p.status === "approved_waiting_client"
    ).length;
    const inProgressCount = projects.filter(
      (p) => p.status === "in_progress"
    ).length;
    const completedCount = projects.filter(
      (p) => p.status === "completed"
    ).length;

    const pipelineValue = projects
      .filter((p) => p.status !== "rejected")
      .reduce((sum, p) => sum + (p.final_price ?? p.ai_estimated_price), 0);

    const lockedDealValue = projects
      .filter((p) => p.status === "in_progress" || p.status === "completed")
      .reduce((sum, p) => sum + (p.final_price ?? p.ai_estimated_price), 0);

    return {
      pendingCount,
      activeOfferCount,
      inProgressCount,
      completedCount,
      pipelineValue,
      lockedDealValue,
    };
  }, [projects]);

  const parsedFinalPrice = Number(finalPriceInput.replace(/[^\d]/g, ""));

  const handleReview = (decision: "approve" | "reject") => {
    if (!selectedProject) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (
      decision === "approve" &&
      (!Number.isFinite(parsedFinalPrice) || parsedFinalPrice < 300000)
    ) {
      setErrorMsg("Masukkan nominal harga penawaran final minimal Rp 300.000.");
      return;
    }

    startTransition(async () => {
      const result = await adminReviewProjectAction({
        projectId: selectedProject.id,
        decision,
        finalPrice: decision === "approve" ? Math.round(parsedFinalPrice) : null,
        adminNotes: adminNotesInput.trim(),
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      setSuccessMsg(
        decision === "approve"
          ? "Penawaran final berhasil dikirim ke klien."
          : "Pesanan proyek ditandai ditolak."
      );
      router.refresh();
    });
  };

  const handleComplete = () => {
    if (!selectedProject) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const result = await adminCompleteProjectAction({
        projectId: selectedProject.id,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      setSuccessMsg("Proyek telah ditandai selesai.");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header & Ringkasan Metrik */}
      <div className="border-b border-[var(--border)] pb-8">
        <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
          Panel Kendali Principal · Sumbu Kode
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Tinjauan Pesanan &amp; Penawaran Resmi
        </h1>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Perlu Tinjauan Awal</p>
            <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[var(--warning)]">
              {metrics.pendingCount}
            </p>
            <p className="mt-1 font-mono-tabular text-[11px] text-[var(--muted)]">
              {metrics.activeOfferCount} menunggu respons klien
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Proyek Aktif / Selesai</p>
            <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[var(--ink)]">
              {metrics.inProgressCount}{" "}
              <span className="text-sm font-normal text-[var(--muted)]">
                / {metrics.completedCount} selesai
              </span>
            </p>
            <p className="mt-1 font-mono-tabular text-[11px] text-[var(--muted)]">
              Total {projects.length} pengajuan masuk
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Potensi Nilai Pipeline</p>
            <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[var(--ink)]">
              {formatIDR(metrics.pipelineValue)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Seluruh proyek non-ditolak
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Nilai Deal &amp; Selesai</p>
            <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[var(--accent)]">
              {formatIDR(metrics.lockedDealValue)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              Kontrak aktif dan rampung
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mt-5 rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-xs text-[var(--danger)]">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="mt-5 rounded-md border border-[var(--success-border)] bg-[var(--success-soft)] px-4 py-3 text-xs text-[var(--success)]">
          {successMsg}
        </div>
      )}

      {/* Split Panel Daftar Pesanan + Panel Detail */}
      {filteredProjects.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center">
          <p className="text-sm font-medium text-[var(--ink)]">
            Tidak ada pesanan pada filter status ini.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Daftar Pesanan Kiri */}
          <div className="space-y-2.5 lg:col-span-5">
            {filteredProjects.map((project) => {
              const isSelected = selectedProject?.id === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(project.id);
                    setSuccessMsg(null);
                  }}
                  className={`w-full rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <ProjectStatusBadge status={project.status} />
                    <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
                      {formatDateID(project.created_at)}
                    </span>
                  </div>
                  <h2 className="mt-2.5 line-clamp-2 text-sm font-semibold text-[var(--ink)]">
                    {project.title}
                  </h2>
                  <p className="mt-1 truncate text-xs text-[var(--muted)]">
                    {project.profiles?.full_name ||
                      project.profiles?.email ||
                      "Klien Terdaftar"}{" "}
                    · {PROJECT_TYPE_LABELS[project.project_type]}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between border-t border-[var(--border)] pt-2.5">
                    <span className="text-[11px] text-[var(--muted)]">
                      {project.final_price ? "Final" : "Estimasi AI"}
                    </span>
                    <span className="font-mono-tabular text-sm font-semibold text-[var(--ink)]">
                      {formatIDR(
                        project.final_price ?? project.ai_estimated_price
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail & Kontrol Penawaran Kanan */}
          <div className="lg:col-span-7">
            {selectedProject && (
              <div className="space-y-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <ProjectStatusBadge status={selectedProject.status} />
                      <span className="font-mono-tabular text-xs text-[var(--muted)]">
                        ID: {selectedProject.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-[var(--ink)]">
                      {selectedProject.title}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Klien:{" "}
                      <span className="font-medium text-[var(--ink)]">
                        {selectedProject.profiles?.full_name || "-"}
                      </span>{" "}
                      ({selectedProject.profiles?.email || "email tidak tersedia"})
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">
                      Estimasi Awal Sistem
                    </p>
                    <p className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                      {formatIDR(selectedProject.ai_estimated_price)}
                    </p>
                  </div>
                </div>

                {/* Deskripsi Kebutuhan Klien */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Spesifikasi Dari Klien
                  </p>
                  <p className="mt-2 whitespace-pre-line rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-[var(--ink)]">
                    {selectedProject.description}
                  </p>
                </div>

                {/* Panel Keputusan Admin */}
                {(selectedProject.status === "pending_review" ||
                  selectedProject.status === "approved_waiting_client") && (
                  <div className="space-y-4 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-5">
                    <div>
                      <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
                        Keputusan &amp; Penawaran Final Studio
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Tetapkan harga final dan catatan pelaksanaan sebelum
                        mengirimkan penawaran resmi ke portal klien.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-final-price">
                        Harga Penawaran Final (IDR)
                      </Label>
                      <Input
                        id="admin-final-price"
                        type="text"
                        inputMode="numeric"
                        value={finalPriceInput}
                        onChange={(e) =>
                          setFinalPriceInput(e.target.value.replace(/[^\d]/g, ""))
                        }
                        className="font-mono-tabular"
                        placeholder="Contoh: 7500000"
                      />
                      <p className="font-mono-tabular text-xs text-[var(--ink)]">
                        Terbaca:{" "}
                        {Number.isFinite(parsedFinalPrice) && parsedFinalPrice > 0
                          ? formatIDR(parsedFinalPrice)
                          : "Rp 0"}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-notes">
                        Catatan Teknis &amp; Termin untuk Klien
                      </Label>
                      <Textarea
                        id="admin-notes"
                        rows={4}
                        value={adminNotesInput}
                        onChange={(e) => setAdminNotesInput(e.target.value)}
                        placeholder="Tuliskan rincian termin pembayaran, jadwal mulai kerja, atau penyesuaian lingkup fitur..."
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReview("approve")}
                      >
                        {isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        <span>
                          {selectedProject.status === "approved_waiting_client"
                            ? "Perbarui & Kirim Ulang Penawaran"
                            : "ACC & Kirim Penawaran"}
                        </span>
                      </Button>

                      <Button
                        type="button"
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => handleReview("reject")}
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Tolak Pesanan</span>
                      </Button>
                    </div>
                  </div>
                )}

                {/* Panel Proyek Sedang Berjalan */}
                {selectedProject.status === "in_progress" && (
                  <div className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
                        Kontrak Aktif Berjalan
                      </p>
                      <p className="mt-1 font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                        Nilai Deal:{" "}
                        {formatIDR(
                          selectedProject.final_price ??
                            selectedProject.ai_estimated_price
                        )}
                      </p>
                      {selectedProject.admin_notes && (
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          Catatan: {selectedProject.admin_notes}
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      disabled={isPending}
                      onClick={handleComplete}
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>Tandai Proyek Selesai</span>
                    </Button>
                  </div>
                )}

                {/* Panel Proyek Selesai / Ditolak */}
                {(selectedProject.status === "completed" ||
                  selectedProject.status === "rejected") && (
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold uppercase tracking-wider text-[var(--muted)]">
                        Arsip Status Akhir
                      </span>
                      {selectedProject.final_price && (
                        <span className="font-mono-tabular text-sm font-semibold text-[var(--ink)]">
                          Final: {formatIDR(selectedProject.final_price)}
                        </span>
                      )}
                    </div>
                    {selectedProject.admin_notes && (
                      <p className="mt-2 whitespace-pre-line text-[var(--ink)]">
                        Catatan: {selectedProject.admin_notes}
                      </p>
                    )}
                  </div>
                )}

                {/* Lampiran Scope Sheet AI */}
                {selectedProject.ai_breakdown && (
                  <>
                    <Separator />
                    <ProjectScopeSheet
                      title={selectedProject.title}
                      projectType={selectedProject.project_type}
                      estimation={selectedProject.ai_breakdown}
                      referenceCode={`PRJ-${selectedProject.id.slice(0, 6).toUpperCase()}`}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
