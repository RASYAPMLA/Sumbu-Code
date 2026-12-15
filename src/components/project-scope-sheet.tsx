import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  COMPLEXITY_LABELS,
  PROJECT_TYPE_LABELS,
  formatIDR,
} from "@/lib/utils";
import type {
  FeatureInclusionStatus,
  ProjectAIBreakdown,
  ProjectType,
} from "@/types/database";

interface ProjectScopeSheetProps {
  title: string;
  projectType: ProjectType;
  estimation: ProjectAIBreakdown;
  referenceCode?: string;
}

const COMPLEXITY_VARIANT = {
  Low: "neutral",
  Medium: "warning",
  High: "accent",
} as const;

const INCLUSION_VARIANT: Record<
  FeatureInclusionStatus,
  "success" | "warning" | "neutral"
> = {
  Termasuk: "success",
  Disederhanakan: "warning",
  "Ditunda ke Fase 2": "neutral",
};

export function ProjectScopeSheet({
  title,
  projectType,
  estimation,
  referenceCode = "SK-DRAFT-01",
}: ProjectScopeSheetProps) {
  const feasibility = estimation.feasibility_status ?? "optimal";
  const unfilteredEstimate =
    estimation.unfiltered_market_estimate_idr ?? estimation.estimated_price_idr;
  const infra = estimation.infrastructure_plan ?? {
    tier_label: "Fleksibel (Free-Tier / Domain Pribadi)",
    monthly_hosting_cost:
      "Rp 0/bulan (Free-tier) atau sesuai paket domain/server pilihan",
    recommended_services: estimation.recommended_tech_stack.slice(0, 3),
  };

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]">
      {/* Header Dokumen Resmi */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-6 py-5">
        <div>
          <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-widest text-[var(--muted)]">
            Lembar Spesifikasi &amp; Rincian Biaya
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-[var(--ink)]">
            {title.trim() || "Draf Pengajuan Sistem Baru"}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Kategori: {PROJECT_TYPE_LABELS[projectType]}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <span className="inline-block rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono-tabular text-xs font-medium text-[var(--ink)]">
            {referenceCode}
          </span>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">
            Penawaran Awal Indikatif
          </p>
        </div>
      </div>

      {/* 1. Banner Status Kelayakan */}
      {feasibility === "over_budget_mvp_recommended" && (
        <div className="border-b border-[var(--warning-border)] bg-[var(--warning-soft)] px-6 py-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
            <div className="space-y-1 text-xs leading-relaxed">
              <p className="font-semibold text-[var(--ink)]">
                Prediksi Skala Penuh:{" "}
                <span className="font-mono-tabular">
                  {formatIDR(unfilteredEstimate)}
                </span>{" "}
                (Melebihi batas maksimal studio Rp 10.000.000).
              </p>
              <p className="text-[var(--muted)]">
                Berikut rekomendasi paket <strong>MVP Fase 1</strong> agar
                sistem inti Anda tetap bisa rilis dan berjalan di bawah batas
                maksimal Sumbu Kode.
              </p>
            </div>
          </div>
        </div>
      )}

      {feasibility === "adjusted_for_budget" && (
        <div className="border-b border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-3.5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <p className="text-xs leading-relaxed text-[var(--ink)]">
              Lingkup fitur disederhanakan agar masuk ke preferensi anggaran
              Anda (perkiraan tanpa penyesuaian:{" "}
              <span className="font-mono-tabular font-semibold">
                {formatIDR(unfilteredEstimate)}
              </span>
              ).
            </p>
          </div>
        </div>
      )}

      {feasibility === "optimal" && (
        <div className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
          <div className="flex items-center gap-2 text-xs text-[var(--success)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span className="font-medium">
              Lingkup Optimal — Spesifikasi sesuai dengan rentang anggaran yang
              dipilih.
            </span>
          </div>
        </div>
      )}

      {/* 2. Biaya Pembuatan vs Biaya Operasional Pihak Ketiga & Durasi */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border)] border-b border-[var(--border)] md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[var(--muted)]">
            Biaya Jasa Pembuatan (Sekali Bayar)
          </p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold tracking-tight text-[var(--ink)]">
            {formatIDR(estimation.estimated_price_idr)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Rentang studio Rp 300 rb – Rp 10 jt
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[var(--muted)]">
            Estimasi Server / Domain Pihak Ketiga
          </p>
          <p className="mt-1.5 font-mono-tabular text-sm font-semibold leading-snug text-[var(--ink)]">
            {infra.monthly_hosting_cost}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            {infra.tier_label}
          </p>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs font-medium text-[var(--muted)]">
            Estimasi Durasi Pengerjaan
          </p>
          <p className="mt-1.5 font-mono-tabular text-2xl font-semibold tracking-tight text-[var(--ink)]">
            {estimation.estimated_days}{" "}
            <span className="text-sm font-normal text-[var(--muted)]">
              hari kerja
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Senin–Jumat, termasuk uji fungsi
          </p>
        </div>
      </div>

      {/* Layanan Infrastruktur Pihak Ketiga */}
      {infra.recommended_services && infra.recommended_services.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)]/60 px-6 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Layanan Infrastruktur:
          </span>
          {infra.recommended_services.map((svc) => (
            <span
              key={svc}
              className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono-tabular text-[11px] text-[var(--ink)]"
            >
              {svc}
            </span>
          ))}
        </div>
      )}

      {/* 3. Tabel Rincian Fitur & Statusnya */}
      <div className="px-6 py-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Rincian Modul, Biaya &amp; Status Cakupan
          </p>
          <span className="font-mono-tabular text-xs text-[var(--muted)]">
            {estimation.feature_breakdown.length} modul
          </span>
        </div>

        <div className="mt-3 divide-y divide-[var(--border)] rounded-md border border-[var(--border)]">
          {estimation.feature_breakdown.map((item, idx) => {
            const inclusion = item.inclusion_status ?? "Termasuk";
            const hasCost = typeof item.estimated_cost_idr === "number";

            return (
              <div
                key={`${item.feature}-${idx}`}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1 pr-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular text-xs text-[var(--muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-medium text-[var(--ink)]">
                      {item.feature}
                    </span>
                  </div>
                  <p className="pl-6 text-xs leading-relaxed text-[var(--muted)]">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-6 sm:shrink-0 sm:flex-col sm:items-end sm:pl-0">
                  {hasCost && (
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--ink)]">
                      {inclusion === "Ditunda ke Fase 2" &&
                      item.estimated_cost_idr === 0
                        ? "Fase 2"
                        : formatIDR(item.estimated_cost_idr)}
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={INCLUSION_VARIANT[inclusion]}>
                      {inclusion}
                    </Badge>
                    <Badge variant={COMPLEXITY_VARIANT[item.complexity]}>
                      {COMPLEXITY_LABELS[item.complexity]}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* 4. Kartu Saran & Analisis Principal Engineer (2 Kolom Editorial) */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border)] md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Analisis Lingkup &amp; Dasar Harga
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
            {estimation.summary}
          </p>
        </div>

        <div className="bg-[var(--surface-subtle)]/40 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Saran Teknis Principal Engineer
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
            {estimation.technical_advice ||
              "Principal Engineer kami akan meninjau kebutuhan detail dan membantu menentukan jalur implementasi yang paling efisien setelah pengajuan masuk."}
          </p>
        </div>
      </div>

      {/* Tech Stack */}
      <div className="border-t border-[var(--border)] px-6 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          Rekomendasi Arsitektur &amp; Stack
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {estimation.recommended_tech_stack.map((tech) => (
            <span
              key={tech}
              className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono-tabular text-xs text-[var(--ink)]"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Footnote */}
      <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-6 py-3.5 text-xs leading-relaxed text-[var(--muted)]">
        Dokumen ini merupakan acuan estimasi awal. Principal Engineer kami akan
        memeriksa kebutuhan secara menyeluruh dan mengirimkan harga penawaran
        final di portal proyek Anda.
      </div>
    </div>
  );
}
