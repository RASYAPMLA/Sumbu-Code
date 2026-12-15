"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calculator,
  Check,
  FileText,
  Loader2,
  PenLine,
} from "lucide-react";
import {
  estimateProjectWithAI,
  expandClientIdeaWithAI,
} from "@/app/actions/ai-estimator";
import { createProjectAction } from "@/app/actions/projects";
import { AuthModalButton } from "@/components/auth-dialog";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { ProjectScopeSheet } from "@/components/project-scope-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  BUDGET_PREFERENCE_OPTIONS,
  ESTIMATOR_PRESETS,
} from "@/lib/studio-data";
import { DRAFT_STORAGE_KEY } from "@/lib/utils";
import type {
  BudgetPreference,
  ProjectAIBreakdown,
  ProjectDraft,
  ProjectType,
} from "@/types/database";

interface ProjectEstimatorProps {
  isAuthenticated: boolean;
  mode?: "landing" | "dashboard";
  onProjectCreated?: () => void;
}

export function ProjectEstimator({
  isAuthenticated,
  mode = "landing",
  onProjectCreated,
}: ProjectEstimatorProps) {
  const router = useRouter();
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [projectType, setProjectType] = useState<ProjectType>("web_app");
  const [budgetPreference, setBudgetPreference] =
    useState<BudgetPreference>("standar_bisnis");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [estimation, setEstimation] = useState<ProjectAIBreakdown | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);

  const [isExpanding, startExpand] = useTransition();
  const [isEstimating, startEstimate] = useTransition();
  const [isSubmitting, startSubmit] = useTransition();

  useEffect(() => {
    if (mode !== "dashboard") return;
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as ProjectDraft;
      if (parsed && parsed.description) {
        setProjectType(parsed.project_type || "web_app");
        setBudgetPreference(parsed.budget_preference || "standar_bisnis");
        setTitle(parsed.title || "");
        setDescription(parsed.description || "");
        setEstimation(parsed.estimation ?? null);
        setRestoredFromDraft(true);
        setInfoMsg(
          "Draf spesifikasi proyek yang Anda buat sebelumnya telah dipulihkan otomatis. Silakan tinjau lalu kirim pengajuan."
        );
      }
    } catch {
      // Ignore invalid sessionStorage data
    }
  }, [mode]);

  const handleSelectPreset = (presetId: string) => {
    const preset = ESTIMATOR_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setProjectType(preset.projectType);
    setBudgetPreference(preset.budgetPreference);
    setTitle(preset.title);
    setDescription(preset.description);
    setEstimation(null);
    setErrorMsg(null);
    setInfoMsg(
      `Template "${preset.shortTitle}" (${preset.priceRangeHint}) dimuat. Anda dapat menyesuaikan jalur biaya atau langsung menghitung estimasi.`
    );
  };

  const handleExpandIdea = () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (description.trim().length < 3) {
      setErrorMsg(
        "Tuliskan minimal 1 kalimat singkat di kolom deskripsi (contoh: web booking barbershop), lalu klik tombol ini."
      );
      return;
    }

    startExpand(async () => {
      const result = await expandClientIdeaWithAI(description, projectType);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setDescription(result.expandedText);
      if (!title.trim()) {
        const firstLine =
          description.trim().split(/[\n.]/)[0]?.slice(0, 80) ?? "";
        if (firstLine) {
          setTitle(firstLine.charAt(0).toUpperCase() + firstLine.slice(1));
        }
      }
      setEstimation(null);
      setInfoMsg(
        "Deskripsi kebutuhan telah dirapikan menjadi poin fitur terstruktur. Silakan periksa kembali sebelum menghitung estimasi."
      );
    });
  };

  const handleEstimate = () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (description.trim().length < 15) {
      setErrorMsg(
        "Jelaskan kebutuhan proyek minimal 15 karakter atau gunakan tombol 'Rapikan Deskripsi Kebutuhan' terlebih dahulu."
      );
      return;
    }

    startEstimate(async () => {
      const result = await estimateProjectWithAI(
        projectType,
        description,
        budgetPreference
      );
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      setEstimation(result.data);
      if (!title.trim()) {
        setTitle("Pengembangan Sistem Baru");
      }
    });
  };

  const saveDraftToSession = () => {
    try {
      const draft: ProjectDraft = {
        title: title.trim() || "Pengembangan Sistem Baru",
        project_type: projectType,
        budget_preference: budgetPreference,
        description: description.trim(),
        estimation,
        savedAt: new Date().toISOString(),
      };
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSubmitAuthenticated = () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!estimation) {
      setErrorMsg("Hitung estimasi terlebih dahulu sebelum mengajukan proyek.");
      return;
    }

    const cleanTitle = title.trim() || "Pengembangan Sistem Baru";
    if (cleanTitle.length < 3) {
      setErrorMsg("Judul proyek minimal 3 karakter.");
      return;
    }

    startSubmit(async () => {
      const result = await createProjectAction({
        title: cleanTitle,
        projectType,
        description: description.trim(),
        aiEstimatedPrice: estimation.estimated_price_idr,
        aiBreakdown: estimation,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      try {
        window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }

      setRestoredFromDraft(false);

      if (mode === "landing") {
        router.push("/dashboard?submitted=1");
        router.refresh();
      } else {
        setTitle("");
        setDescription("");
        setEstimation(null);
        setActivePresetId(null);
        setInfoMsg(
          "Pengajuan proyek berhasil dikirim. Principal Engineer kami akan meninjau dan mengirimkan penawaran final."
        );
        router.refresh();
        onProjectCreated?.();
      }
    });
  };

  const busy = isExpanding || isEstimating || isSubmitting;

  return (
    <div className="space-y-6">
      {restoredFromDraft && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--ink)]">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[var(--accent)]" />
            <span>
              Draf dari halaman utama berhasil dipulihkan. Pastikan seluruh
              spesifikasi sesuai sebelum mengirim.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
              setRestoredFromDraft(false);
              setInfoMsg(null);
            }}
            className="font-medium text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Hapus Penanda Draf
          </button>
        </div>
      )}

      {/* 4 Preset Template Cepat (Rp 300 rb – Rp 10 jt) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label>Mulai Cepat dari 4 Spektrum Proyek</Label>
          <span className="font-mono-tabular text-xs text-[var(--muted)]">
            Rentang resmi Rp 300 rb – Rp 10 jt
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {ESTIMATOR_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`group flex flex-col justify-between rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div>
                  <span className="block text-xs font-semibold leading-snug text-[var(--ink)]">
                    {preset.label}
                  </span>
                  <span className="mt-1 block font-mono-tabular text-[11px] font-medium text-[var(--accent)]">
                    {preset.priceRangeHint}
                  </span>
                </div>
                <span className="mt-2.5 font-mono-tabular text-[11px] text-[var(--muted)]">
                  {preset.typicalTimeline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Split-Pane Workbench: Form Input + Lembar Penawaran */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Kiri */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-5">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="estimator-type">Jenis Sistem</Label>
              <Select
                value={projectType}
                onValueChange={(val) => {
                  setProjectType(val as ProjectType);
                  setEstimation(null);
                }}
              >
                <SelectTrigger id="estimator-type">
                  <SelectValue placeholder="Pilih kategori proyek" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="website">
                    Website Bisnis / Landing Page / Katalog WA
                  </SelectItem>
                  <SelectItem value="web_app">
                    Web App Custom / Kasir / Sistem Operasional
                  </SelectItem>
                  <SelectItem value="mobile_app">
                    Aplikasi Mobile Android &amp; iOS
                  </SelectItem>
                  <SelectItem value="other">
                    Sistem Khusus / Integrasi API
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Preferensi Biaya & Infrastruktur */}
            <div className="space-y-2">
              <Label>Preferensi Biaya &amp; Infrastruktur</Label>
              <div className="space-y-2">
                {BUDGET_PREFERENCE_OPTIONS.map((opt) => {
                  const selected = budgetPreference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBudgetPreference(opt.id);
                        setEstimation(null);
                      }}
                      className={`w-full rounded-md border p-3 text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--ink)]">
                          {opt.title}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-medium text-[var(--accent)]">
                          {opt.rangeLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                        {opt.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimator-title">Nama / Judul Proyek</Label>
              <Input
                id="estimator-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Sistem Booking & Kasir Klinik Pratama"
                maxLength={140}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="estimator-desc">Deskripsi Kebutuhan</Label>
                <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
                  {description.length}/6000
                </span>
              </div>
              <Textarea
                id="estimator-desc"
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tulis ide singkat (misal: web booking barbershop) lalu klik 'Rapikan Deskripsi Kebutuhan', atau tuliskan daftar fitur yang Anda inginkan..."
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-[var(--muted)]">
                  Masih bingung menulis spesifikasi?
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExpandIdea}
                  disabled={busy}
                >
                  {isExpanding ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <PenLine className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isExpanding
                      ? "Menyusun draf..."
                      : "Rapikan Deskripsi Kebutuhan"}
                  </span>
                </Button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--danger)]">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)]">
                {infoMsg}
              </div>
            )}

            <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleEstimate}
                disabled={busy}
              >
                {isEstimating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Calculator className="h-4 w-4" />
                )}
                <span>
                  {isEstimating
                    ? "Menganalisis Lingkup & Biaya..."
                    : "Hitung Estimasi Biaya & Waktu"}
                </span>
              </Button>

              {estimation && (
                <div className="pt-1">
                  {isAuthenticated ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      className="w-full border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                      onClick={handleSubmitAuthenticated}
                      disabled={busy}
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>
                        {isSubmitting
                          ? "Mengirim Pengajuan..."
                          : "Ajukan Proyek ke Tim Studio"}
                      </span>
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <GoogleAuthButton
                        label="Ajukan Proyek Ini (Login Google)"
                        nextPath="/dashboard?draft=1"
                        onBeforeRedirect={saveDraftToSession}
                        variant="outline"
                        size="lg"
                        className="w-full border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]"
                      />
                      <AuthModalButton
                        label="Atau Masuk / Daftar dengan Email"
                        nextPath="/dashboard?draft=1"
                        onBeforeRedirect={saveDraftToSession}
                        variant="ghost"
                        size="sm"
                        className="w-full"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Lembar Penawaran Teknis Kanan */}
        <div className="lg:col-span-7">
          {estimation ? (
            <ProjectScopeSheet
              title={title}
              projectType={projectType}
              estimation={estimation}
            />
          ) : (
            <div className="flex h-full min-h-[460px] flex-col justify-between rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/60 p-8">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="mt-5 font-mono-tabular text-xs uppercase tracking-widest text-[var(--muted)]">
                  Pratinjau Dokumen Penawaran
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-[var(--ink)]">
                  Lembar Spesifikasi &amp; Rincian Biaya akan muncul di sini
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--muted)]">
                  Pilih salah satu template di atas atau tentukan preferensi
                  biaya &amp; infrastruktur di panel kiri, lalu tekan{" "}
                  <strong className="font-medium text-[var(--ink)]">
                    Hitung Estimasi Biaya &amp; Waktu
                  </strong>{" "}
                  untuk melihat rincian biaya per modul, estimasi server pihak
                  ketiga, serta rekomendasi MVP jika lingkup melebihi batas
                  studio Rp 10 juta.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-3">
                <div>
                  <p className="font-mono-tabular text-xs text-[var(--muted)]">
                    01 / Jujur &amp; Terbuka
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                    Memisahkan biaya jasa studio dan estimasi biaya server bulanan
                  </p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xs text-[var(--muted)]">
                    02 / Rp 300 rb – 10 jt
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                    Opsi free-tier Rp 0/bln hingga sistem operasional multi-cabang
                  </p>
                </div>
                <div>
                  <p className="font-mono-tabular text-xs text-[var(--muted)]">
                    03 / Rekomendasi MVP
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                    Bila lingkup melebihi Rp 10 jt, sistem memetakan fase rilis
                    awal
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
