import Link from "next/link";
import { ArrowDownRight, ArrowRight, CheckCircle2 } from "lucide-react";
import { AuthModalButton } from "@/components/auth-dialog";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { ProjectEstimator } from "@/components/project-estimator";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { translateAuthError } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/server";
import {
  CASE_STUDIES,
  SERVICE_OFFERINGS,
  TARGET_AUDIENCE_SEGMENTS,
  WORKFLOW_STAGES,
} from "@/lib/studio-data";
import type { Profile } from "@/types/database";

interface HomePageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const authNotice =
    typeof params.auth === "string" ? params.auth : undefined;
  const errorMessageParam =
    typeof params.error_message === "string"
      ? params.error_message
      : typeof params.error === "string"
      ? translateAuthError(params.error)
      : undefined;
  const nextParam =
    typeof params.next === "string" && params.next.startsWith("/")
      ? params.next
      : "/dashboard";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    profile = (data as Profile | null) ?? null;
  }

  const featuredService = SERVICE_OFFERINGS.find((s) => s.featured);
  const secondaryServices = SERVICE_OFFERINGS.filter((s) => !s.featured);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteHeader
        profile={profile}
        userEmail={user?.email ?? null}
        context="landing"
      />

      {authNotice === "required" && !user && (
        <div className="border-b border-[var(--accent-border)] bg-[var(--accent-soft)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6 lg:px-8">
            <p className="text-[var(--ink)]">
              Silakan masuk terlebih dahulu untuk mengakses halaman portal proyek.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <AuthModalButton
                label="Masuk Email"
                nextPath={nextParam}
                size="sm"
              />
              <GoogleAuthButton
                label="Masuk dengan Google"
                nextPath={nextParam}
                size="sm"
              />
            </div>
          </div>
        </div>
      )}

      {(authNotice === "error" || errorMessageParam) && !user && (
        <div className="border-b border-[var(--danger-border)] bg-[var(--danger-soft)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-[var(--danger)] sm:px-6 lg:px-8">
            <p>
              {errorMessageParam ||
                "Proses autentikasi gagal atau dibatalkan. Silakan coba masuk kembali."}
            </p>
            <AuthModalButton
              label="Buka Panel Masuk"
              nextPath={nextParam}
              variant="outline"
              size="sm"
            />
          </div>
        </div>
      )}

      <main>
        {/* 1. Asymmetric Editorial Hero */}
        <section className="border-b border-[var(--border)] py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                  Studio Rekayasa Perangkat Lunak · Jakarta &amp; Bandung
                </p>

                <h1 className="mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-[var(--ink)] sm:text-5xl lg:text-[3.35rem]">
                  Kami merancang dan membangun website serta aplikasi bisnis yang{" "}
                  <span className="font-serif text-[1.12em] font-normal italic">
                    siap dipakai kerja
                  </span>
                  —bukan sekadar pajangan.
                </h1>

                <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                  Mulai dari katalog UMKM berkecepatan tinggi, sistem reservasi
                  &amp; kasir multi-cabang, hingga aplikasi mobile tim lapangan.
                  Setiap pengajuan diperiksa langsung oleh Principal Engineer
                  kami dengan rincian biaya dan jadwal kerja yang mengikat.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-3.5">
                  <Button asChild size="lg">
                    <a href="#estimator">
                      <span>Hitung Estimasi Proyek</span>
                      <ArrowDownRight className="h-4 w-4" />
                    </a>
                  </Button>

                  <Button asChild variant="outline" size="lg">
                    <a href="#studi-kasus">Lihat Studi Kasus</a>
                  </Button>

                  {user && (
                    <Button asChild variant="ghost" size="lg">
                      <Link
                        href={
                          profile?.role === "admin" ? "/admin" : "/dashboard"
                        }
                      >
                        <span>
                          {profile?.role === "admin"
                            ? "Buka Panel Studio"
                            : "Buka Portal Klien"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              {/* Studio Operational Ledger (Right 5 cols) */}
              <aside className="lg:col-span-5">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
                    <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-widest text-[var(--muted)]">
                      Ringkasan Operasi Studio
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] text-[var(--success)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                      Menerima Klien Baru
                    </span>
                  </div>

                  <dl className="divide-y divide-[var(--border)]">
                    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                      <dt className="text-xs text-[var(--muted)]">
                        Kapasitas Kuartal Ini
                      </dt>
                      <dd className="font-mono-tabular text-sm font-medium text-[var(--ink)]">
                        2 slot tersisa
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                      <dt className="text-xs text-[var(--muted)]">
                        Rentang Harga Studio
                      </dt>
                      <dd className="font-mono-tabular text-sm font-medium text-[var(--ink)]">
                        Rp 300.000 – Rp 10.000.000
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                      <dt className="text-xs text-[var(--muted)]">
                        Infrastruktur &amp; Hosting
                      </dt>
                      <dd className="text-right text-xs font-medium text-[var(--ink)]">
                        Free-tier Rp 0/bln atau domain/server pribadi
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                      <dt className="text-xs text-[var(--muted)]">
                        Kepemilikan Kode Sumber
                      </dt>
                      <dd className="font-mono-tabular text-sm font-medium text-[var(--ink)]">
                        100% Milik Klien
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 px-5 py-3.5">
                      <dt className="text-xs text-[var(--muted)]">
                        Garansi Pemeliharaan
                      </dt>
                      <dd className="font-mono-tabular text-sm font-medium text-[var(--ink)]">
                        30 hari pasca-rilis
                      </dd>
                    </div>
                  </dl>

                  <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-4">
                    <p className="text-xs leading-relaxed text-[var(--muted)]">
                      Tidak yakin menentukan anggaran? Gunakan{" "}
                      <a
                        href="#estimator"
                        className="font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[var(--accent)]"
                      >
                        Lembar Estimator di bawah
                      </a>{" "}
                      untuk menyusun rincian fitur sebelum berdiskusi dengan tim
                      kami.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* 2. Services Section (Asymmetric 7:5 Split, NOT 3 equal columns) */}
        <section id="layanan" className="border-b border-[var(--border)] py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                01 / Cakupan Layanan
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Dirancang sesuai masalah{" "}
                <span className="font-serif text-[1.08em] font-normal italic">
                  operasional
                </span>{" "}
                yang perlu diselesaikan.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
                Kami tidak menjual paket template yang dipaksakan. Setiap
                sistem dibangun bersih dari kebutuhan bisnis Anda saat ini dan
                mudah dikembangkan saat tim bertambah besar.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {featuredService && (
                <div className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-7 lg:col-span-7">
                  <div>
                    <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                      <span className="font-mono-tabular text-xs font-medium text-[var(--muted)]">
                        {featuredService.code} · LAYANAN UTAMA
                      </span>
                      <span className="font-mono-tabular text-xs text-[var(--muted)]">
                        {featuredService.typicalDuration}
                      </span>
                    </div>

                    <h3 className="mt-6 text-2xl font-semibold tracking-tight text-[var(--ink)]">
                      {featuredService.title}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium text-[var(--accent)]">
                      {featuredService.tagline}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                      {featuredService.description}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t border-[var(--border)] pt-5">
                      {featuredService.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-[var(--ink)]"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
                    <div>
                      <p className="text-xs text-[var(--muted)]">
                        Kisaran investasi
                      </p>
                      <p className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                        {featuredService.startingPrice}
                      </p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <a href="#estimator">Simulasikan Kebutuhan</a>
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-6 lg:col-span-5">
                {secondaryServices.map((service) => (
                  <div
                    key={service.code}
                    className="flex flex-1 flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono-tabular text-xs font-medium text-[var(--muted)]">
                          {service.code}
                        </span>
                        <span className="font-mono-tabular text-xs text-[var(--muted)]">
                          {service.typicalDuration}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold tracking-tight text-[var(--ink)]">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                        {service.description}
                      </p>
                      <ul className="mt-4 space-y-1.5">
                        {service.deliverables.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs text-[var(--ink)]"
                          >
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--muted)]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                      <span className="font-mono-tabular text-sm font-semibold text-[var(--ink)]">
                        {service.startingPrice}
                      </span>
                      <a
                        href="#estimator"
                        className="text-xs font-medium text-[var(--accent)] hover:underline underline-offset-4"
                      >
                        Hitung biaya →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2B. Untuk Siapa Jasa Ini (2x2 Editorial Matrix) */}
        <section
          id="untuk-siapa"
          className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/40 py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                  02 / Untuk Siapa Jasa Ini
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                  Dari warung lokal hingga bisnis{" "}
                  <span className="font-serif text-[1.08em] font-normal italic">
                    multi-cabang
                  </span>
                  —dibangun sesuai skala masalahnya.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                Anda tidak harus beranggaran puluhan juta untuk mulai merapikan
                operasional atau hadir secara profesional di internet.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] md:grid-cols-2">
              {TARGET_AUDIENCE_SEGMENTS.map((item) => (
                <div
                  key={item.code}
                  className="flex flex-col justify-between bg-[var(--surface)] p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--muted)]">
                        SEGMEN {item.code}
                      </span>
                      <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono-tabular text-xs font-medium text-[var(--accent)]">
                        {item.budgetHint}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--ink)]">
                      {item.segment}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-[var(--muted)]">
                      Contoh: {item.examples}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                      {item.needSolved}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. 4-Stage Workflow Ledger */}
        <section
          id="alur-kerja"
          className="border-b border-[var(--border)] py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                  03 / Alur Kerja Studio
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                  Empat tahap yang{" "}
                  <span className="font-serif text-[1.08em] font-normal italic">
                    terukur
                  </span>{" "}
                  dari draf hingga produksi.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                Setiap persetujuan harga dan tenggat tercatat rapi di portal
                klien agar tidak ada pekerjaan yang melebar tanpa kesepakatan.
              </p>
            </div>

            <div className="mt-12 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {WORKFLOW_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="grid grid-cols-1 items-start gap-4 py-7 md:grid-cols-12 md:gap-8"
                >
                  <div className="flex items-baseline gap-4 md:col-span-4">
                    <span className="font-mono-tabular text-sm font-semibold text-[var(--accent)]">
                      {stage.step}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[var(--ink)]">
                        {stage.title}
                      </h3>
                      <p className="mt-0.5 font-mono-tabular text-xs text-[var(--muted)]">
                        {stage.duration}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--muted)] md:col-span-5">
                    {stage.summary}
                  </p>

                  <div className="md:col-span-3 md:text-right">
                    <span className="inline-block rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono-tabular text-xs text-[var(--ink)]">
                      {stage.artifact}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Selected Case Studies (Editorial Alternating Split) */}
        <section
          id="studi-kasus"
          className="border-b border-[var(--border)] py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                04 / Studi Kasus Terpilih
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Rekam jejak sistem yang{" "}
                <span className="font-serif text-[1.08em] font-normal italic">
                  menangani transaksi nyata
                </span>
                .
              </h2>
            </div>

            <div className="mt-12 space-y-8">
              {CASE_STUDIES.map((cs, index) => (
                <article
                  key={cs.id}
                  className="grid grid-cols-1 gap-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 lg:grid-cols-12"
                >
                  <div
                    className={`space-y-4 lg:col-span-7 ${
                      index % 2 === 1 ? "lg:order-2" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-xs text-[var(--muted)]">
                      <span>{cs.id}</span>
                      <span>·</span>
                      <span>{cs.sector}</span>
                      <span>·</span>
                      <span>{cs.year}</span>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-[var(--muted)]">
                        {cs.client}
                      </p>
                      <h3 className="mt-1.5 text-xl font-semibold leading-snug tracking-tight text-[var(--ink)] sm:text-2xl">
                        {cs.title}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Masalah Lapangan
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                          {cs.problem}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Keputusan Rekayasa
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                          {cs.solution}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {cs.stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono-tabular text-[11px] text-[var(--ink)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div
                    className={`flex flex-col justify-between rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] p-5 lg:col-span-5 ${
                      index % 2 === 1 ? "lg:order-1" : ""
                    }`}
                  >
                    <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--muted)]">
                      Dampak Operasional Terukur
                    </p>
                    <div className="my-5 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                      {cs.metrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="flex items-baseline justify-between gap-4 py-3.5"
                        >
                          <span className="text-xs text-[var(--muted)]">
                            {metric.label}
                          </span>
                          <span className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                            {metric.value}
                          </span>
                        </div>
                      ))}
                    </div>
                    <a
                      href="#estimator"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline underline-offset-4"
                    >
                      <span>Rencanakan sistem serupa untuk bisnis Anda</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Interactive Project Scope & Cost Estimator */}
        <section id="estimator" className="py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono-tabular text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                05 / Estimator Lingkup &amp; Biaya Proyek
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
                Susun rincian kebutuhan dan dapatkan{" "}
                <span className="font-serif text-[1.08em] font-normal italic">
                  lembar penawaran awal
                </span>
                .
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
                Tidak perlu memahami istilah teknis yang rumit. Pilih template
                yang mendekati kebutuhan usaha Anda atau tuliskan ide singkat,
                lalu hitung estimasi waktu dan biayanya.
              </p>
            </div>

            <div className="mt-10">
              <ProjectEstimator
                isAuthenticated={Boolean(user)}
                mode="landing"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-12">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">
              Sumbu Kode
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Studio Rekayasa Website, Web App Bisnis &amp; Aplikasi Mobile ·
              Senin–Jumat, 09.00–18.00 WIB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--muted)]">
            <a href="#layanan" className="hover:text-[var(--ink)]">
              Layanan
            </a>
            <a href="#untuk-siapa" className="hover:text-[var(--ink)]">
              Untuk Siapa
            </a>
            <a href="#alur-kerja" className="hover:text-[var(--ink)]">
              Alur Kerja
            </a>
            <a href="#studi-kasus" className="hover:text-[var(--ink)]">
              Studi Kasus
            </a>
            <a href="#estimator" className="hover:text-[var(--ink)]">
              Estimator
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
