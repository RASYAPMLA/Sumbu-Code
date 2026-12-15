import { z } from "zod";
import { STUDIO_MAX_PRICE_IDR, STUDIO_MIN_PRICE_IDR } from "@/lib/utils";
import type {
  BudgetPreference,
  FeasibilityStatus,
  FeatureBreakdownItem,
  InfrastructurePlan,
  ProjectAIBreakdown,
  ProjectType,
} from "@/types/database";

export const ProjectTypeSchema = z.enum([
  "website",
  "mobile_app",
  "web_app",
  "other",
]);

export const BudgetPreferenceSchema = z.enum([
  "hemat_gratis",
  "standar_bisnis",
  "maksimal_custom",
]);

export const ExpandInputSchema = z.object({
  shortIdea: z
    .string()
    .trim()
    .min(3, "Tuliskan minimal beberapa kata ide proyek Anda.")
    .max(500, "Ide awal maksimal 500 karakter."),
  projectType: ProjectTypeSchema,
});

export const EstimateInputSchema = z.object({
  projectType: ProjectTypeSchema,
  description: z
    .string()
    .trim()
    .min(15, "Jelaskan kebutuhan proyek minimal 15 karakter agar estimasi akurat.")
    .max(6000, "Deskripsi proyek maksimal 6.000 karakter."),
  budgetPreference: BudgetPreferenceSchema.default("standar_bisnis"),
});

const FeatureBreakdownSchema = z.object({
  feature: z.string().trim().min(2).max(140),
  description: z.string().trim().min(4).max(400),
  complexity: z.enum(["Low", "Medium", "High"]),
  estimated_cost_idr: z.coerce.number().finite().min(0),
  inclusion_status: z.enum([
    "Termasuk",
    "Disederhanakan",
    "Ditunda ke Fase 2",
  ]),
});

const InfrastructurePlanSchema = z.object({
  tier_label: z.string().trim().min(2).max(120),
  monthly_hosting_cost: z.string().trim().min(2).max(120),
  recommended_services: z
    .array(z.string().trim().min(1).max(80))
    .min(1)
    .max(6),
});

const AIEstimateResponseSchema = z.object({
  estimated_price_idr: z.coerce.number().finite(),
  unfiltered_market_estimate_idr: z.coerce.number().finite(),
  feasibility_status: z.enum([
    "optimal",
    "adjusted_for_budget",
    "over_budget_mvp_recommended",
  ]),
  estimated_days: z.coerce.number().finite(),
  infrastructure_plan: InfrastructurePlanSchema,
  recommended_tech_stack: z
    .array(z.string().trim().min(1).max(60))
    .min(1)
    .max(10),
  feature_breakdown: z.array(FeatureBreakdownSchema).min(1).max(15),
  summary: z.string().trim().min(10).max(1500),
  technical_advice: z.string().trim().min(10).max(1500),
});

const ExpandResponseSchema = z.object({
  expanded_description: z.string().trim().min(20).max(3000),
});

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const API_TIMEOUT_MS = 8000;

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callGroqJson(
  model: "openai/gpt-oss-120b" | "llama-3.3-70b-versatile",
  systemPrompt: string,
  userPrompt: string
): Promise<unknown> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing");
  }

  const response = await fetch(GROQ_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Groq (${model}) HTTP ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(`Groq (${model}) returned empty content`);
  }

  return JSON.parse(extractJsonString(content));
}

async function callGeminiJson(
  systemPrompt: string,
  userPrompt: string
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const response = await fetch(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    }),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 200)}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) {
    throw new Error("Gemini returned empty content");
  }

  return JSON.parse(extractJsonString(content));
}

function projectTypeLabel(type: ProjectType): string {
  switch (type) {
    case "website":
      return "Website Bisnis / Landing Page / Katalog / Company Profile";
    case "web_app":
      return "Aplikasi Web Custom / Kasir / Sistem Operasional";
    case "mobile_app":
      return "Aplikasi Mobile Android & iOS";
    case "other":
      return "Sistem Khusus / Integrasi Custom";
  }
}

function budgetPreferencePromptLabel(pref: BudgetPreference): string {
  switch (pref) {
    case "hemat_gratis":
      return "Jalur Hemat / Infrastruktur Gratis (Target Rp 300.000 – Rp 1.500.000, hosting & database free-tier Rp 0/bulan)";
    case "standar_bisnis":
      return "Jalur Bisnis Siap Pakai (Target Rp 1.500.000 – Rp 5.000.000, custom domain .com/.id & database penuh)";
    case "maksimal_custom":
      return "Jalur Sistem Kompleks / Maksimal Studio (Target Rp 5.000.000 – Rp 10.000.000, sistem operasional terintegrasi)";
  }
}

function defaultInfrastructurePlan(
  pref: BudgetPreference,
  projectType: ProjectType
): InfrastructurePlan {
  if (pref === "hemat_gratis") {
    return {
      tier_label: "Infrastruktur Gratis (Free-Tier)",
      monthly_hosting_cost: "Rp 0/bulan (Subdomain gratis)",
      recommended_services: [
        "Vercel Hobby / Cloudflare Pages",
        projectType === "website"
          ? "Konten statis / Google Sheets"
          : "Supabase Free Tier (500 MB DB)",
      ],
    };
  }
  if (pref === "standar_bisnis") {
    return {
      tier_label: "Domain Pribadi + Cloud Free-Tier",
      monthly_hosting_cost: "~Rp 180.000/tahun (Domain .com) + Hosting Rp 0/bulan",
      recommended_services: [
        "Domain .com / .id (Niagahoster / Cloudflare)",
        "Vercel / Cloudflare Pages",
        "Supabase Free Tier",
      ],
    };
  }
  return {
    tier_label: "Produksi Skala UMKM / Multi-User",
    monthly_hosting_cost:
      "Rp 0 – Rp 400.000/bulan (Tergantung volume transaksi & penyimpanan)",
    recommended_services: [
      "Custom Domain .com / .id",
      "Vercel Pro / VPS Cloud Indonesia",
      "Supabase PostgreSQL + Object Storage",
    ],
  };
}

function localExpandIdea(shortIdea: string, projectType: ProjectType): string {
  const cleanIdea = shortIdea.trim().replace(/\s+/g, " ");
  const lower = cleanIdea.toLowerCase();

  const modules: string[] = [];

  if (/(booking|jadwal|reservasi|barber|klinik|salon|antrean|janji)/.test(lower)) {
    modules.push(
      "Kalender reservasi slot waktu secara real-time beserta pilihan layanan/staf dan konfirmasi otomatis"
    );
  }
  if (/(kasir|pos|pembayaran|transaksi|invoice|tagihan|bayar|qris|midtrans)/.test(lower)) {
    modules.push(
      "Modul transaksi & pencatatan pembayaran (tunai/QRIS/transfer), pembuatan invoice atau struk, serta rekap omzet harian"
    );
  }
  if (/(katalog|produk|toko|umkm|order|belanja|checkout|whatsapp|\bwa\b)/.test(lower)) {
    modules.push(
      "Halaman katalog produk dengan kategori, pencarian cepat, detail varian, dan alur checkout terstruktur ke WhatsApp"
    );
  }
  if (/(stok|gudang|inventori|barang|cabang|barcode|qr)/.test(lower)) {
    modules.push(
      "Manajemen stok masuk-keluar, peringatan stok menipis, serta pelacakan mutasi antar-unit"
    );
  }
  if (/(laporan|ekspor|excel|pdf|analitik|dashboard|rekap)/.test(lower)) {
    modules.push(
      "Dashboard ringkasan operasional dan ekspor laporan berkala ke format PDF/Excel"
    );
  }

  if (modules.length === 0) {
    modules.push(
      "Halaman utama yang menjelaskan alur kerja inti dan kebutuhan pengguna secara langsung",
      "Panel admin terpusat untuk mengelola data master, status transaksi/permintaan, dan pengaturan konten",
      "Autentikasi pengguna dengan pembagian hak akses yang jelas serta riwayat aktivitas"
    );
  }

  const platformNote =
    projectType === "mobile_app"
      ? "Aplikasi dirancang berjalan lancar di perangkat Android dan iOS dengan sinkronisasi data ke backend terpusat."
      : projectType === "web_app"
      ? "Sistem berjalan berbasis web responsif untuk operasional harian tim di desktop maupun tablet/ponsel."
      : projectType === "website"
      ? "Website dioptimalkan untuk kecepatan muat di jaringan seluler, tampilan rapi di desktop & ponsel, serta mudah diperbarui."
      : "Sistem dirancang modular agar mudah diintegrasikan dengan alur operasional yang sudah berjalan.";

  return [
    `Kebutuhan utama: ${cleanIdea}.`,
    "",
    "Cakupan fitur yang diharapkan:",
    ...modules.map((item, idx) => `${idx + 1}. ${item}.`),
    `${modules.length + 1}. Panel pengelolaan admin untuk memantau data masuk, memperbarui status, dan mengunduh rekap operasional.`,
    "",
    platformNote,
  ].join("\n");
}

function roundToFiftyThousand(amount: number): number {
  return Math.round(amount / 50_000) * 50_000;
}

function localEstimateCalculator(
  projectType: ProjectType,
  description: string,
  budgetPreference: BudgetPreference
): ProjectAIBreakdown {
  const lower = description.toLowerCase();

  const budgetCeilingMap: Record<BudgetPreference, number> = {
    hemat_gratis: 1_500_000,
    standar_bisnis: 5_000_000,
    maksimal_custom: STUDIO_MAX_PRICE_IDR,
  };
  const selectedCeiling = budgetCeilingMap[budgetPreference];

  const isSimpleLanding =
    projectType === "website" &&
    /(landing\s*page|satu halaman|1 halaman|linktree|profil singkat|katalog wa|checkout wa|whatsapp)/.test(
      lower
    ) &&
    !/(kasir|pos|multi[-\s]?cabang|booking real-time|erp|marketplace)/.test(lower);

  const baseConfig: Record<
    ProjectType,
    { price: number; days: number; stack: string[] }
  > = {
    website: {
      price: isSimpleLanding && budgetPreference === "hemat_gratis" ? 350_000 : 850_000,
      days: isSimpleLanding ? 3 : 6,
      stack: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel Free Tier"],
    },
    web_app: {
      price: budgetPreference === "hemat_gratis" ? 1_200_000 : 2_500_000,
      days: 12,
      stack: [
        "Next.js App Router",
        "TypeScript",
        "Supabase Auth & PostgreSQL",
        "Tailwind CSS",
      ],
    },
    mobile_app: {
      price: 4_500_000,
      days: 18,
      stack: [
        "React Native (Expo)",
        "TypeScript",
        "Supabase REST API",
        "Cloud Storage",
      ],
    },
    other: {
      price: 1_500_000,
      days: 8,
      stack: ["Next.js", "TypeScript", "PostgreSQL", "REST / Webhook API"],
    },
  };

  const base = baseConfig[projectType];
  let unfilteredTotal = base.price;
  let totalDays = base.days;
  const stack = [...base.stack];
  const rawItems: Array<{
    price: number;
    days: number;
    heavy?: boolean;
    item: Omit<FeatureBreakdownItem, "estimated_cost_idr" | "inclusion_status">;
  }> = [];

  rawItems.push({
    price: base.price,
    days: base.days,
    item: {
      feature: "Arsitektur Inti & Desain Antarmuka",
      description:
        "Perancangan struktur halaman, tata letak responsif desktop & seluler, serta konfigurasi proyek siap produksi.",
      complexity: projectType === "website" ? "Low" : "Medium",
    },
  });

  // High-complexity / over-budget enterprise triggers
  const highComplexityRules: Array<{
    pattern: RegExp;
    marketPrice: number;
    days: number;
    label: string;
    desc: string;
  }> = [
    {
      pattern: /(ojek\s*online|ride[-\s]?hailing|driver.*customer|antar\s*jemput)/,
      marketPrice: 18_000_000,
      days: 35,
      label: "Aplikasi Multi-Sisi Pengemudi & Pelanggan",
      desc: "Membutuhkan aplikasi terpisah untuk pelanggan, mitra pengemudi, pencocokan order real-time, dan panel dispatch.",
    },
    {
      pattern: /(marketplace\s*multi[-\s]?vendor|multi[-\s]?vendor|banyak\s*penjual|escrow)/,
      marketPrice: 14_000_000,
      days: 28,
      label: "Mesin Marketplace Multi-Vendor & Rekening Bersama",
      desc: "Manajemen saldo penjual, pemisahan komisi otomatis, ongkos kirim multi-kurir, dan resolusi sengketa.",
    },
    {
      pattern: /(live\s*gps|tracking\s*gps|real[-\s]?time\s*gps|lacak\s*lokasi\s*kurir)/,
      marketPrice: 8_500_000,
      days: 14,
      label: "Pelacakan GPS Real-Time & Geofencing",
      desc: "Layanan latar belakang lokasi di perangkat, streaming koordinat via WebSocket, dan kuota API peta berbayar.",
    },
    {
      pattern: /(video\s*streaming|live\s*streaming|webrtc|transcoding)/,
      marketPrice: 12_000_000,
      days: 20,
      label: "Infrastruktur Video Streaming & Transcoding",
      desc: "Server media latensi rendah, CDN video khusus, dan bandwidth berbiaya variabel tinggi.",
    },
    {
      pattern: /(erp\b|akuntansi\s*lengkap|jurnal\s*umum|neraca\s*otomatis|manufaktur\s*bom)/,
      marketPrice: 15_000_000,
      days: 30,
      label: "Modul ERP & Akuntansi Pembukuan Penuh",
      desc: "Siklus akuntansi ganda (double-entry ledger), pengadaan, produksi, dan audit konsolidasi.",
    },
    {
      pattern: /(mobile\s*ios\s*android\s*native|native\s*ios|swift.*kotlin|android\s*&\s*ios\s*native)/,
      marketPrice: 16_000_000,
      days: 32,
      label: "Dual Native Codebase (Swift iOS & Kotlin Android)",
      desc: "Pembangunan dan pemeliharaan dua basis kode native terpisah sekaligus proses review App Store & Play Store.",
    },
  ];

  const detectedHeavyLabels: string[] = [];
  for (const hRule of highComplexityRules) {
    if (hRule.pattern.test(lower)) {
      unfilteredTotal += hRule.marketPrice;
      totalDays += hRule.days;
      detectedHeavyLabels.push(hRule.label);
      rawItems.push({
        price: hRule.marketPrice,
        days: hRule.days,
        heavy: true,
        item: {
          feature: hRule.label,
          description: hRule.desc,
          complexity: "High",
        },
      });
    }
  }

  const standardRules: Array<{
    pattern: RegExp;
    price: number;
    days: number;
    stackAdd?: string;
    heavy?: boolean;
    item: Omit<FeatureBreakdownItem, "estimated_cost_idr" | "inclusion_status">;
  }> = [
    {
      pattern: /(login|akun|auth|role|peran|hak akses|member|karyawan|staf)/,
      price: 750_000,
      days: 2,
      item: {
        feature: "Autentikasi & Pembagian Hak Akses",
        description:
          "Sistem masuk pengguna aman dengan pemisahan peran (mis. Owner, Admin, Staf).",
        complexity: "Medium",
      },
    },
    {
      pattern: /(payment\s*gateway\s*otomatis|midtrans|xendit|duitku|tripay)/,
      price: 2_250_000,
      days: 5,
      stackAdd: "Midtrans / Xendit Webhook",
      heavy: budgetPreference === "hemat_gratis",
      item: {
        feature: "Integrasi Payment Gateway Otomatis",
        description:
          "Pembayaran VA/QRIS otomatis via webhook, verifikasi signature, dan pembaruan status lunas seketika.",
        complexity: "High",
      },
    },
    {
      pattern: /(checkout\s*(?:wa|whatsapp)|order\s*(?:wa|whatsapp)|katalog)/,
      price: 250_000,
      days: 2,
      item: {
        feature: "Katalog Produk & Checkout Terstruktur WhatsApp",
        description:
          "Daftar produk, filter kategori, dan tombol pesan yang langsung menyusun rincian order ke WhatsApp.",
        complexity: "Low",
      },
    },
    {
      pattern: /(booking|jadwal|reservasi|slot|kalender|antrean|shift)/,
      price: 1_250_000,
      days: 4,
      item: {
        feature: "Sistem Penjadwalan & Slot Waktu",
        description:
          "Pengecekan ketersediaan jadwal agar pesanan tidak bentrok beserta status konfirmasi.",
        complexity: "Medium",
      },
    },
    {
      pattern: /(kasir|pos\b|struk|thermal|cabang|multi[-\s]?cabang)/,
      price: 2_250_000,
      days: 6,
      item: {
        feature: "Modul Kasir POS & Operasional Cabang",
        description:
          "Antarmuka transaksi cepat untuk kasir meja depan, pencetakan struk, dan rekap per shift.",
        complexity: "High",
      },
    },
    {
      pattern: /(stok|gudang|inventori|mutasi|barcode|qr|sku)/,
      price: 1_750_000,
      days: 5,
      item: {
        feature: "Manajemen Stok & Riwayat Mutasi Barang",
        description:
          "Pencatatan barang masuk-keluar, peringatan stok minimum, dan riwayat mutasi unit.",
        complexity: "Medium",
      },
    },
    {
      pattern: /(laporan|ekspor|excel|pdf|csv|grafik|rekap|omzet)/,
      price: 850_000,
      days: 3,
      item: {
        feature: "Laporan & Ekspor Rekapitulasi",
        description:
          "Ringkasan angka operasional dengan filter tanggal serta ekspor ke format Excel/PDF.",
        complexity: "Medium",
      },
    },
    {
      pattern: /(cms|panel\s*admin|kelola\s*konten|portofolio|artikel|blog)/,
      price: 550_000,
      days: 2,
      item: {
        feature: "Panel Admin Pengelolaan Konten",
        description:
          "Halaman admin untuk menambah dan mengubah produk, portofolio, atau informasi usaha tanpa menyentuh kode.",
        complexity: "Low",
      },
    },
  ];

  for (const rule of standardRules) {
    if (rule.pattern.test(lower)) {
      unfilteredTotal += rule.price;
      totalDays += rule.days;
      if (rule.stackAdd && !stack.includes(rule.stackAdd)) {
        stack.push(rule.stackAdd);
      }
      rawItems.push({
        price: rule.price,
        days: rule.days,
        heavy: rule.heavy,
        item: rule.item,
      });
    }
  }

  rawItems.push({
    price: isSimpleLanding && budgetPreference === "hemat_gratis" ? 100_000 : 350_000,
    days: 2,
    item: {
      feature: "Pengujian Alur Utama & Deploy Produksi",
      description:
        "Uji fungsi di desktop & ponsel, penyiapan domain/hosting, serta serah terima akses penuh.",
      complexity: "Low",
    },
  });
  unfilteredTotal +=
    isSimpleLanding && budgetPreference === "hemat_gratis" ? 100_000 : 350_000;

  if (description.length > 750 && unfilteredTotal < STUDIO_MAX_PRICE_IDR) {
    unfilteredTotal += 650_000;
    totalDays += 2;
  }

  const roundedUnfiltered = Math.max(
    STUDIO_MIN_PRICE_IDR,
    roundToFiftyThousand(unfilteredTotal)
  );

  let feasibilityStatus: FeasibilityStatus = "optimal";
  let finalStudioPrice = roundedUnfiltered;
  let finalDays = Math.max(3, totalDays);

  if (roundedUnfiltered > STUDIO_MAX_PRICE_IDR || detectedHeavyLabels.length > 0) {
    feasibilityStatus = "over_budget_mvp_recommended";
    finalStudioPrice = Math.min(
      STUDIO_MAX_PRICE_IDR,
      Math.max(5_500_000, selectedCeiling)
    );
    finalDays = Math.min(30, Math.max(14, Math.round(totalDays * 0.55)));
  } else if (roundedUnfiltered > selectedCeiling) {
    feasibilityStatus = "adjusted_for_budget";
    finalStudioPrice = Math.max(STUDIO_MIN_PRICE_IDR, selectedCeiling);
    finalDays = Math.max(4, Math.round(totalDays * 0.75));
  } else {
    finalStudioPrice = Math.max(
      STUDIO_MIN_PRICE_IDR,
      Math.min(STUDIO_MAX_PRICE_IDR, roundedUnfiltered)
    );
  }

  const featureBreakdown: FeatureBreakdownItem[] = [];
  let runningIncludedTotal = 0;

  for (let i = 0; i < rawItems.length; i++) {
    const entry = rawItems[i];
    let inclusion: FeatureBreakdownItem["inclusion_status"] = "Termasuk";
    let itemCost = roundToFiftyThousand(entry.price);

    if (feasibilityStatus === "over_budget_mvp_recommended") {
      if (entry.heavy) {
        inclusion = "Ditunda ke Fase 2";
        itemCost = 0;
      } else if (i > 0 && i < rawItems.length - 1 && rawItems.length > 5) {
        inclusion = "Disederhanakan";
      }
    } else if (feasibilityStatus === "adjusted_for_budget") {
      if (entry.heavy || (i > 2 && i < rawItems.length - 1)) {
        inclusion = "Disederhanakan";
        itemCost = Math.max(150_000, roundToFiftyThousand(entry.price * 0.6));
      }
    }

    if (inclusion !== "Ditunda ke Fase 2") {
      runningIncludedTotal += itemCost;
    }

    featureBreakdown.push({
      ...entry.item,
      estimated_cost_idr: itemCost,
      inclusion_status: inclusion,
    });
  }

  // Rebalance included feature costs so itemized sum aligns cleanly with finalStudioPrice
  const includedIndices = featureBreakdown
    .map((f, idx) => (f.inclusion_status !== "Ditunda ke Fase 2" ? idx : -1))
    .filter((idx) => idx !== -1);

  if (includedIndices.length > 0 && runningIncludedTotal > 0) {
    const scale = finalStudioPrice / runningIncludedTotal;
    let adjustedSum = 0;
    for (let k = 0; k < includedIndices.length; k++) {
      const idx = includedIndices[k];
      if (k === includedIndices.length - 1) {
        featureBreakdown[idx].estimated_cost_idr = Math.max(
          50_000,
          finalStudioPrice - adjustedSum
        );
      } else {
        const scaled = Math.max(
          50_000,
          roundToFiftyThousand((featureBreakdown[idx].estimated_cost_idr ?? 0) * scale)
        );
        featureBreakdown[idx].estimated_cost_idr = scaled;
        adjustedSum += scaled;
      }
    }
  }

  let infraPlan = defaultInfrastructurePlan(budgetPreference, projectType);
  if (feasibilityStatus === "over_budget_mvp_recommended") {
    infraPlan = {
      tier_label: "MVP Web-First (Cloud Free/Starter)",
      monthly_hosting_cost:
        "Rp 0 – Rp 350.000/bulan (Fase 1 tanpa server media/peta berat)",
      recommended_services: [
        "Next.js di Vercel",
        "Supabase PostgreSQL + Auth",
        "Custom Domain .com/.id",
      ],
    };
  }

  let summary = "";
  let technicalAdvice = "";

  if (feasibilityStatus === "over_budget_mvp_recommended") {
    const heavyText =
      detectedHeavyLabels.length > 0
        ? detectedHeavyLabels.join(", ")
        : "jumlah modul operasional yang diminta sekaligus";
    summary = `Kebutuhan penuh yang Anda tulis memiliki estimasi pasar realistis sekitar ${new Intl.NumberFormat(
      "id-ID"
    ).format(
      roundedUnfiltered
    )} Rupiah karena mencakup ${heavyText}. Agar tetap dapat dikerjakan dalam batas maksimal Sumbu Kode (${new Intl.NumberFormat(
      "id-ID"
    ).format(
      STUDIO_MAX_PRICE_IDR
    )} Rupiah), paket di atas memfokuskan pengerjaan pada MVP Fase 1 dengan durasi ${finalDays} hari kerja.`;
    technicalAdvice = `Proyek seperti ${heavyText} terlalu berisiko jika dipaksakan selesai sekaligus di bawah Rp 10 juta karena melibatkan arsitektur real-time, pemeliharaan dua platform, atau biaya API pihak ketiga yang tinggi. Strategi terbaik: luncurkan MVP Fase 1 berbasis web responsif terlebih dahulu (alur pemesanan inti, admin pencatat, dan konfirmasi manual/WhatsApp) di kisaran Rp ${new Intl.NumberFormat(
      "id-ID"
    ).format(
      finalStudioPrice
    )}. Setelah transaksi harian terbukti berjalan dan menghasilkan arus kas, baru kembangkan modul Fase 2 secara bertahap.`;
  } else if (feasibilityStatus === "adjusted_for_budget") {
    summary = `Dengan preferensi ${budgetPreferencePromptLabel(
      budgetPreference
    )}, seluruh kebutuhan dasar disesuaikan agar tetap masuk di angka Rp ${new Intl.NumberFormat(
      "id-ID"
    ).format(
      finalStudioPrice
    )} dalam ${finalDays} hari kerja efektif (dibandingkan lingkup penuh tanpa penyesuaian sekitar Rp ${new Intl.NumberFormat(
      "id-ID"
    ).format(roundedUnfiltered)}).`;
    technicalAdvice =
      budgetPreference === "hemat_gratis"
        ? "Untuk menjaga biaya pembuatan tetap di bawah Rp 1,5 juta sekaligus nol biaya server bulanan, gunakan Vercel/Cloudflare Pages dan Supabase Free Tier. Alur pembayaran disarankan memakai transfer bank + konfirmasi otomatis ke WhatsApp atau pencatatan Google Sheets sebelum berinvestasi ke payment gateway berbayar."
        : "Beberapa modul sekunder disederhanakan pada rilis awal agar jadwal dan biaya tetap terjaga. Anda tetap bisa menambahkan fitur lanjutan kapan saja di fase berikutnya tanpa merombak database utama.";
  } else {
    summary = `Kebutuhan ${projectTypeLabel(
      projectType
    )} ini realistis dan sesuai dengan jalur anggaran yang dipilih (${budgetPreferencePromptLabel(
      budgetPreference
    )}), dengan estimasi biaya Rp ${new Intl.NumberFormat("id-ID").format(
      finalStudioPrice
    )} dan waktu pengerjaan ${finalDays} hari kerja efektif.`;
    technicalAdvice =
      budgetPreference === "hemat_gratis"
        ? "Lingkup proyek sangat cocok dijalankan di infrastruktur free-tier (Vercel + Supabase/statis) sehingga pengeluaran bulanan Anda Rp 0. Jika nanti membutuhkan alamat .com/.id, cukup beli domain sekitar Rp 180.000/tahun."
        : "Arsitektur disiapkan langsung menggunakan database relasional dan struktur kode modular agar mudah dikembangkan oleh tim internal Anda setelah serah terima.";
  }

  return {
    estimated_price_idr: finalStudioPrice,
    unfiltered_market_estimate_idr: roundedUnfiltered,
    feasibility_status: feasibilityStatus,
    estimated_days: finalDays,
    budget_preference: budgetPreference,
    infrastructure_plan: infraPlan,
    recommended_tech_stack: stack.slice(0, 6),
    feature_breakdown: featureBreakdown,
    summary,
    technical_advice: technicalAdvice,
    estimation_source: "local-calculator",
  };
}

export async function runExpandClientIdea(
  shortIdea: string,
  projectType: ProjectType
): Promise<
  | { ok: true; expandedText: string; source: string }
  | { ok: false; error: string }
> {
  const parsed = ExpandInputSchema.safeParse({ shortIdea, projectType });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Input ide proyek tidak valid.",
    };
  }

  const { shortIdea: idea, projectType: type } = parsed.data;
  const systemPrompt = [
    "Anda adalah Principal Engineer & Product Designer di studio perangkat lunak independen Indonesia (Sumbu Kode).",
    "Tugas Anda: mengubah ide singkat calon klien menjadi draf deskripsi kebutuhan teknis yang jelas, lugas, dan membumi dalam Bahasa Indonesia.",
    "Dilarang memakai bahasa klise AI seperti 'Revolusi Digital', 'Solusi Masa Depan', 'Level Berikutnya', 'Powered by AI', atau emoji.",
    'Kembalikan HANYA objek JSON valid dengan satu kunci: { "expanded_description": "..." }.',
    "Isi expanded_description harus berupa paragraf singkat diikuti daftar fitur bernomor (4-6 poin konkret) yang relevan untuk jenis proyek.",
  ].join("\n");

  const userPrompt = `Jenis proyek: ${projectTypeLabel(
    type
  )}\nIde singkat klien: "${idea}"\nBuat draf deskripsi kebutuhan teknis yang siap diestimasi.`;

  // Layer 1: Groq Primary (openai/gpt-oss-120b)
  try {
    const raw = await callGroqJson("openai/gpt-oss-120b", systemPrompt, userPrompt);
    const validated = ExpandResponseSchema.parse(raw);
    return {
      ok: true,
      expandedText: validated.expanded_description,
      source: "groq-primary",
    };
  } catch {
    // Fall through to Layer 2
  }

  // Layer 2: Groq Backup (llama-3.3-70b-versatile)
  try {
    const raw = await callGroqJson(
      "llama-3.3-70b-versatile",
      systemPrompt,
      userPrompt
    );
    const validated = ExpandResponseSchema.parse(raw);
    return {
      ok: true,
      expandedText: validated.expanded_description,
      source: "groq-backup",
    };
  } catch {
    // Fall through to Layer 3
  }

  // Layer 3: Gemini 2.5 Flash
  try {
    const raw = await callGeminiJson(systemPrompt, userPrompt);
    const validated = ExpandResponseSchema.parse(raw);
    return {
      ok: true,
      expandedText: validated.expanded_description,
      source: "gemini",
    };
  } catch {
    // Fall through to Layer 4
  }

  // Layer 4: Deterministic Local Expander
  return {
    ok: true,
    expandedText: localExpandIdea(idea, type),
    source: "local-calculator",
  };
}

function normalizeEstimate(
  rawEstimate: z.infer<typeof AIEstimateResponseSchema>,
  budgetPreference: BudgetPreference,
  source: ProjectAIBreakdown["estimation_source"]
): ProjectAIBreakdown {
  const safePrice = Math.max(
    STUDIO_MIN_PRICE_IDR,
    Math.min(
      STUDIO_MAX_PRICE_IDR,
      roundToFiftyThousand(rawEstimate.estimated_price_idr)
    )
  );

  const safeUnfiltered = Math.max(
    safePrice,
    roundToFiftyThousand(rawEstimate.unfiltered_market_estimate_idr)
  );

  let feasibilityStatus: FeasibilityStatus = rawEstimate.feasibility_status;
  if (safeUnfiltered > STUDIO_MAX_PRICE_IDR) {
    feasibilityStatus = "over_budget_mvp_recommended";
  }

  const safeDays = Math.max(
    2,
    Math.min(180, Math.round(rawEstimate.estimated_days))
  );

  const normalizedFeatures: FeatureBreakdownItem[] =
    rawEstimate.feature_breakdown.map((item) => ({
      feature: item.feature,
      description: item.description,
      complexity: item.complexity,
      estimated_cost_idr: Math.max(
        0,
        roundToFiftyThousand(item.estimated_cost_idr)
      ),
      inclusion_status: item.inclusion_status,
    }));

  return {
    estimated_price_idr: safePrice,
    unfiltered_market_estimate_idr: safeUnfiltered,
    feasibility_status: feasibilityStatus,
    estimated_days: safeDays,
    budget_preference: budgetPreference,
    infrastructure_plan: rawEstimate.infrastructure_plan,
    recommended_tech_stack: rawEstimate.recommended_tech_stack,
    feature_breakdown: normalizedFeatures,
    summary: rawEstimate.summary,
    technical_advice: rawEstimate.technical_advice,
    estimation_source: source,
  };
}

export async function runEstimateProjectWithAI(
  projectType: ProjectType,
  description: string,
  budgetPreference: BudgetPreference = "standar_bisnis"
): Promise<
  | { ok: true; data: ProjectAIBreakdown }
  | { ok: false; error: string }
> {
  const parsed = EstimateInputSchema.safeParse({
    projectType,
    description,
    budgetPreference,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Deskripsi proyek tidak valid untuk diestimasi.",
    };
  }

  const {
    projectType: type,
    description: cleanDescription,
    budgetPreference: pref,
  } = parsed.data;

  const systemPrompt = [
    "Anda adalah Principal Technical Consultant di Sumbu Kode (software house independen Indonesia).",
    "RENTANG HARGA RESMI SUMBU KODE: Minimal Rp 300.000 (300000) hingga Maksimal Rp 10.000.000 (10000000).",
    "ATURAN PENILAIAN JUJUR & ANTI-KLISE:",
    "- Jangan gunakan bahasa promosi klise AI ('Revolusi Digital', 'Solusi Masa Depan', 'Level Berikutnya', 'Powered by AI') maupun emoji.",
    "- Jika proyek sesuai anggaran (300000–10000000), berikan estimasi yang akurat & transparan; untuk landing page sederhana / katalog WA di jalur hemat, harga wajar mulai Rp 300.000 – Rp 1.500.000.",
    "- Jika klien memilih jalur hemat_gratis atau meminta fitur banyak dengan anggaran kecil, sarankan alternatif hemat yang masuk akal (misal: Vercel/Cloudflare Pages + Supabase Free Tier Rp 0/bulan, Google Sheets, atau WhatsApp Checkout daripada payment gateway berbayar).",
    "- Jika permintaan klien terlalu rumit/berat sehingga biaya pasar realistisnya di atas Rp 10.000.000 (misal: ojek online, marketplace multi-vendor, live GPS tracking, video streaming, ERP penuh, aplikasi native iOS+Android terpisah):",
    "  1) Isi unfiltered_market_estimate_idr dengan prediksi realistis pasar (di atas 10000000, misal 18000000 - 45000000).",
    "  2) Set feasibility_status = 'over_budget_mvp_recommended'.",
    "  3) Set estimated_price_idr <= 10000000 sebagai paket MVP Fase 1 yang tetap bisa dikerjakan Sumbu Kode.",
    "  4) Tandai fitur berat dengan inclusion_status = 'Ditunda ke Fase 2' (estimated_cost_idr = 0) atau 'Disederhanakan', dan fitur inti MVP sebagai 'Termasuk'.",
    "  5) Di technical_advice, jelaskan dengan jujur KENAPA proyek penuh tersebut terlalu berat untuk batas Rp 10 juta, berapa perkiraan biaya aslinya, dan strategi memecahnya menjadi MVP Fase 1.",
    "",
    "Kembalikan HANYA JSON valid sesuai skema tepat berikut:",
    "{",
    '  "estimated_price_idr": integer (wajib 300000 <= nilai <= 10000000),',
    '  "unfiltered_market_estimate_idr": integer (>= estimated_price_idr; boleh > 10000000 jika proyek skala besar),',
    '  "feasibility_status": "optimal" | "adjusted_for_budget" | "over_budget_mvp_recommended",',
    '  "estimated_days": integer (hari kerja efektif),',
    '  "infrastructure_plan": {',
    '    "tier_label": string (contoh: "Infrastruktur Gratis Free-Tier" atau "Domain Pribadi + Cloud Starter"),',
    '    "monthly_hosting_cost": string (contoh: "Rp 0/bulan (Vercel & Supabase Free Tier)" atau "~Rp 180.000/tahun domain .com"),',
    '    "recommended_services": string[] (1-5 nama layanan konkret)',
    "  },",
    '  "recommended_tech_stack": string[],',
    '  "feature_breakdown": [',
    "    {",
    '      "feature": string,',
    '      "description": string,',
    '      "complexity": "Low" | "Medium" | "High",',
    '      "estimated_cost_idr": integer (>= 0),',
    '      "inclusion_status": "Termasuk" | "Disederhanakan" | "Ditunda ke Fase 2"',
    "    }",
    "  ],",
    '  "summary": string (penjelasan lugas alasan angka estimasi muncul),',
    '  "technical_advice": string (saran teknis jujur dari Principal Engineer)',
    "}",
  ].join("\n");

  const userPrompt = [
    `Jenis Proyek: ${projectTypeLabel(type)}`,
    `Preferensi Biaya & Infrastruktur Klien: ${budgetPreferencePromptLabel(pref)}`,
    "",
    "Spesifikasi Kebutuhan Klien:",
    cleanDescription,
  ].join("\n");

  // Layer 1 (Primary - Groq openai/gpt-oss-120b)
  try {
    const raw = await callGroqJson("openai/gpt-oss-120b", systemPrompt, userPrompt);
    const validated = AIEstimateResponseSchema.parse(raw);
    return {
      ok: true,
      data: normalizeEstimate(validated, pref, "groq-primary"),
    };
  } catch {
    // Fall through to Layer 2
  }

  // Layer 2 (Secondary - Groq Backup llama-3.3-70b-versatile)
  try {
    const raw = await callGroqJson(
      "llama-3.3-70b-versatile",
      systemPrompt,
      userPrompt
    );
    const validated = AIEstimateResponseSchema.parse(raw);
    return {
      ok: true,
      data: normalizeEstimate(validated, pref, "groq-backup"),
    };
  } catch {
    // Fall through to Layer 3
  }

  // Layer 3 (Tertiary - Gemini 2.5 Flash)
  try {
    const raw = await callGeminiJson(systemPrompt, userPrompt);
    const validated = AIEstimateResponseSchema.parse(raw);
    return {
      ok: true,
      data: normalizeEstimate(validated, pref, "gemini"),
    };
  } catch {
    // Fall through to Layer 4
  }

  // Layer 4 (Last-Resort Local Calculator)
  return {
    ok: true,
    data: localEstimateCalculator(type, cleanDescription, pref),
  };
}
