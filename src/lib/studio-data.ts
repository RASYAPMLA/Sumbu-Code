import type { BudgetPreference, ProjectType } from "@/types/database";

export interface BudgetPreferenceOption {
  id: BudgetPreference;
  title: string;
  rangeLabel: string;
  shortDesc: string;
}

export const BUDGET_PREFERENCE_OPTIONS: BudgetPreferenceOption[] = [
  {
    id: "hemat_gratis",
    title: "Jalur Hemat / Infrastruktur Gratis",
    rangeLabel: "Rp 300 rb – Rp 1,5 jt",
    shortDesc:
      "Menggunakan layanan free-tier (Vercel/Cloudflare Pages, Supabase Free Tier, atau subdomain gratis tanpa biaya server bulanan). Ideal untuk landing page, profil usaha, dan katalog WhatsApp.",
  },
  {
    id: "standar_bisnis",
    title: "Jalur Bisnis Siap Pakai",
    rangeLabel: "Rp 1,5 jt – Rp 5 jt",
    shortDesc:
      "Domain .com/.id pribadi, database relasional & login user penuh, serta panel pengelolaan konten untuk operasional harian UMKM atau perusahaan.",
  },
  {
    id: "maksimal_custom",
    title: "Jalur Sistem Kompleks / Maksimal",
    rangeLabel: "Rp 5 jt – Rp 10 jt",
    shortDesc:
      "Web app multi-peran, modul kasir/stok/laporan terintegrasi, dan arsitektur khusus hingga batas maksimal Rp 10 juta.",
  },
];

export interface EstimatorPreset {
  id: string;
  label: string;
  shortTitle: string;
  priceRangeHint: string;
  projectType: ProjectType;
  budgetPreference: BudgetPreference;
  title: string;
  description: string;
  typicalTimeline: string;
}

export const ESTIMATOR_PRESETS: EstimatorPreset[] = [
  {
    id: "landing-katalog-wa",
    label: "1. Landing Page & Katalog WA",
    shortTitle: "Landing Page & Katalog WA",
    priceRangeHint: "Mulai Rp 300 rb – Rp 750 rb",
    projectType: "website",
    budgetPreference: "hemat_gratis",
    title: "Landing Page Usaha & Katalog Produk Order WhatsApp",
    description:
      "Website satu sampai tiga halaman yang ringan dan cepat dibuka di HP untuk usaha lokal atau UMKM. Menampilkan profil singkat usaha, daftar produk/layanan unggulan beserta harga, galeri foto, serta tombol pesan langsung ke WhatsApp dengan format pesan otomatis. Dideploy di infrastruktur gratis (Vercel/Cloudflare Pages) tanpa biaya server bulanan.",
    typicalTimeline: "3–6 hari kerja",
  },
  {
    id: "company-profile-bisnis",
    label: "2. Company Profile & Portofolio Bisnis",
    shortTitle: "Company Profile & Portofolio Bisnis",
    priceRangeHint: "Rp 1 jt – Rp 2,5 jt",
    projectType: "website",
    budgetPreference: "standar_bisnis",
    title: "Website Company Profile & Arsip Portofolio Bisnis",
    description:
      "Website profil perusahaan bergaya editorial dengan domain resmi (.com/.id) untuk membangun kepercayaan klien korporat. Mencakup halaman beranda, profil tim & legalitas, daftar layanan terperinci, halaman studi kasus/portofolio yang dapat diperbarui sendiri melalui panel admin ringan, formulir permintaan penawaran, serta optimasi SEO dasar.",
    typicalTimeline: "6–10 hari kerja",
  },
  {
    id: "booking-pos-umkm",
    label: "3. Sistem Booking & Kasir POS UMKM",
    shortTitle: "Sistem Booking & Kasir POS UMKM",
    priceRangeHint: "Rp 3,5 jt – Rp 6,5 jt",
    projectType: "web_app",
    budgetPreference: "maksimal_custom",
    title: "Aplikasi Web Sistem Booking Jadwal & Kasir POS UMKM",
    description:
      "Aplikasi web operasional untuk bisnis jasa dan ritel (seperti barbershop, klinik, bengkel, atau kafe). Mencakup jadwal reservasi pelanggan per slot waktu/staf agar tidak bentrok, modul kasir POS di meja depan, cetak struk, pencatatan pembayaran tunai & QRIS, riwayat transaksi harian, dan ekspor laporan omzet ke Excel.",
    typicalTimeline: "14–22 hari kerja",
  },
  {
    id: "operasional-multi-cabang-stok",
    label: "4. Aplikasi Operasional Multi-Cabang & Stok",
    shortTitle: "Aplikasi Operasional Multi-Cabang & Stok",
    priceRangeHint: "Rp 7 jt – Rp 10 jt",
    projectType: "web_app",
    budgetPreference: "maksimal_custom",
    title: "Aplikasi Operasional Multi-Cabang, Mutasi Gudang & Rekap Stok",
    description:
      "Sistem operasional terpusat untuk usaha dengan beberapa cabang atau gudang. Fitur meliputi pembagian hak akses (Owner, Kepala Gudang, Admin Cabang), pencatatan stok masuk-keluar dengan pemindaian QR/SKU via kamera browser, peringatan stok menipis otomatis, pencatatan mutasi barang antar-cabang, log audit aktivitas staf, serta laporan rekap penjualan & persediaan bulanan.",
    typicalTimeline: "20–30 hari kerja",
  },
];

export interface ServiceOffering {
  code: string;
  type: ProjectType;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  startingPrice: string;
  typicalDuration: string;
  featured?: boolean;
}

export const SERVICE_OFFERINGS: ServiceOffering[] = [
  {
    code: "SVC-01",
    type: "web_app",
    title: "Web App Custom & Sistem Internal",
    tagline: "Pengganti spreadsheet yang mulai kewalahan.",
    description:
      "Kami membangun sistem operasional yang mengikuti alur kerja nyata perusahaan Anda—dari manajemen kasir, inventori multi-cabang, portal mitra, hingga sistem penagihan dengan hak akses bertingkat.",
    deliverables: [
      "Arsitektur database relasional & audit log",
      "Panel admin berbasis peran (RBAC)",
      "Laporan ekspor PDF/XLSX & rekap kasir",
      "Dokumentasi teknis & pelatihan tim internal",
    ],
    startingPrice: "Rp 2.500.000 – Rp 10.000.000",
    typicalDuration: "12–30 hari kerja",
    featured: true,
  },
  {
    code: "SVC-02",
    type: "website",
    title: "Website Bisnis & Katalog Transaksional",
    tagline: "Cepat diakses di jaringan seluler, opsi hosting Rp 0/bulan.",
    description:
      "Landing page, profil perusahaan, hingga katalog produk dengan checkout terarah ke WhatsApp maupun payment link. Tersedia pilihan infrastruktur free-tier tanpa biaya langganan server bulanan.",
    deliverables: [
      "Desain antarmuka responsif tanpa template pasaran",
      "Opsi deploy gratis (Vercel/Cloudflare) atau domain pribadi",
      "Struktur SEO teknis & pelacakan konversi",
    ],
    startingPrice: "Mulai Rp 300.000",
    typicalDuration: "3–12 hari kerja",
  },
  {
    code: "SVC-03",
    type: "mobile_app",
    title: "Aplikasi Mobile & Operasional Lapangan",
    tagline: "Praktis di genggaman staf lapangan dan pelanggan.",
    description:
      "Aplikasi mobile lintas platform atau web-app mobile-first untuk pencatatan stok gudang, absensi lapangan, hingga portal pelanggan yang terhubung ke backend terpusat.",
    deliverables: [
      "Build Android siap uji & distribusi internal/Play Store",
      "Pemindaian QR/barcode & sinkronisasi data terpusat",
      "Terhubung langsung dengan dashboard admin web",
    ],
    startingPrice: "Rp 5.000.000 – Rp 10.000.000",
    typicalDuration: "18–30 hari kerja",
  },
];

export interface WorkflowStage {
  step: string;
  title: string;
  duration: string;
  summary: string;
  artifact: string;
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: "01",
    title: "Bedah Kebutuhan & Lingkup",
    duration: "Hari 1–2",
    summary:
      "Anda menyusun gambaran awal lewat estimator, lalu Principal Engineer kami meninjau alur data, batasan fitur, serta menetapkan harga dan jadwal pasti sebelum satu baris kode pun ditulis.",
    artifact: "Dokumen Penawaran Final",
  },
  {
    step: "02",
    title: "Rancangan Alur & Antarmuka",
    duration: "Hari 3–5",
    summary:
      "Kami memetakan skema database dan layar kerja utama agar tim Anda bisa langsung menguji alur klik dan tata letak sebelum masuk ke fase rekayasa penuh.",
    artifact: "Wireframe & Skema Data",
  },
  {
    step: "03",
    title: "Pengembangan Bertahap",
    duration: "Minggu 2–4",
    summary:
      "Setiap modul dibangun dalam siklus mingguan dengan tautan staging aktif. Anda memantau progres nyata di lingkungan uji coba, bukan menunggu sampai hari terakhir.",
    artifact: "Staging Link & Uji Coba",
  },
  {
    step: "04",
    title: "Peluncuran & Serah Terima Penuh",
    duration: "Hari Terakhir",
    summary:
      "Deploy ke infrastruktur gratis atau server produksi milik Anda, serah terima kode sumber penuh tanpa kunci kepemilikan, sesi pendampingan admin, plus garansi perbaikan bug 30 hari.",
    artifact: "Repositori & Garansi 30 Hari",
  },
];

export interface TargetAudienceSegment {
  code: string;
  segment: string;
  budgetHint: string;
  examples: string;
  needSolved: string;
}

export const TARGET_AUDIENCE_SEGMENTS: TargetAudienceSegment[] = [
  {
    code: "01",
    segment: "Pemilik UMKM, Toko Lokal & Pekerja Mandiri",
    budgetHint: "Rp 300 rb – Rp 1,5 jt",
    examples: "Kedai kopi, barbershop, katering, butik, atau jasa rumahan",
    needSolved:
      "Butuh landing page cepat atau katalog produk rapi yang langsung mengarahkan pembeli ke WhatsApp, tanpa terbebani biaya sewa server bulanan.",
  },
  {
    code: "02",
    segment: "Perusahaan Jasa, Klinik & Praktik Profesional",
    budgetHint: "Rp 1,5 jt – Rp 5 jt",
    examples: "Klinik kesehatan, konsultan, kontraktor, agensi, atau kantor hukum",
    needSolved:
      "Butuh website company profile berdomain resmi (.com/.id) dengan arsip studi kasus/portofolio, formulir penawaran, atau jadwal reservasi slot pelanggan.",
  },
  {
    code: "03",
    segment: "Bisnis Ritel, Gudang & Operasional Multi-Cabang",
    budgetHint: "Rp 5 jt – Rp 10 jt",
    examples: "Minimarket, distributor B2B, bengkel, atau toko dengan 2+ gudang",
    needSolved:
      "Sudah kewalahan dengan pencatatan manual/spreadsheet dan butuh kasir POS, mutasi stok barang, pembagian hak akses staf, serta laporan omzet otomatis.",
  },
  {
    code: "04",
    segment: "Perintis Startup & Tim Validasi Produk (MVP)",
    budgetHint: "Paket MVP ≤ Rp 10 jt",
    examples: "Founder tahap awal yang menguji model bisnis baru ke pasar nyata",
    needSolved:
      "Butuh versi awal (MVP Fase 1) yang fungsional dalam 2–4 minggu untuk menguji transaksi pelanggan pertama tanpa membakar modal ratusan juta di awal.",
  },
];

export interface CaseStudy {
  id: string;
  sector: string;
  year: string;
  client: string;
  title: string;
  problem: string;
  solution: string;
  stack: string[];
  metrics: { label: string; value: string }[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: "CS-2026-01",
    sector: "Distribusi F&B",
    year: "2026",
    client: "Pabrik Roti & Distributor B2B — Bandung",
    title: "Portal Pemesanan Grosir & Penagihan Tempo untuk 140 Toko Mitra",
    problem:
      "Pesanan harian dari puluhan toko cabang sebelumnya masuk lewat pesan chat yang tercecer, menyebabkan selisih rekap stok dan keterlambatan tagihan jatuh tempo.",
    solution:
      "Kami merancang portal pemesanan B2B berbasis web dengan harga khusus per tingkatan mitra, pemotongan kuota produksi otomatis, dan pengingat jatuh tempo terpusat untuk tim keuangan.",
    stack: ["Next.js", "PostgreSQL", "Row Level Security", "PDF Invoice Engine"],
    metrics: [
      { label: "Kesalahan Rekap Order", value: "-92%" },
      { label: "Waktu Tutup Buku Harian", value: "12 menit" },
      { label: "Mitra Aktif Mingguan", value: "142 toko" },
    ],
  },
  {
    id: "CS-2026-02",
    sector: "Jasa Kesehatan & Grooming",
    year: "2026",
    client: "Jaringan Klinik Perawatan — Jakarta Selatan",
    title: "Sistem Reservasi Multi-Cabang & Kasir Terintegrasi Komisi Staf",
    problem:
      "Resepsionis di tiga cabang mencatat jadwal secara manual sementara perhitungan komisi terapis memakan waktu dua hari kerja setiap akhir bulan.",
    solution:
      "Dibangun satu web app kasir & booking dengan pemetaan ruang praktik per jam, konfirmasi slot via WhatsApp, serta kalkulasi komisi otomatis saat transaksi dinyatakan lunas.",
    stack: ["TypeScript", "Next.js App Router", "Supabase Auth", "Thermal Print API"],
    metrics: [
      { label: "Slot Kosong Mendadak", value: "-44%" },
      { label: "Rekap Komisi Bulanan", value: "Otomatis" },
      { label: "Kecepatan Checkout Kasir", value: "18 detik" },
    ],
  },
  {
    id: "CS-2025-09",
    sector: "Logistik & Konstruksi",
    year: "2025",
    client: "Kontraktor Pengadaan Material — Surabaya",
    title: "Aplikasi Pencatatan Mutasi Material Lapangan & Bukti Terima Digital",
    problem:
      "Mandor proyek sering kesulitan melaporkan kedatangan barang di lokasi proyek dengan sinyal tidak stabil, membuat kantor pusat terlambat menyetujui pembayaran vendor.",
    solution:
      "Aplikasi mobile ringan dengan antrean lokal (offline queue) untuk foto surat jalan, tanda tangan digital di layar ponsel, dan sinkronisasi otomatis ke dashboard pengadaan.",
    stack: ["React Native", "REST API", "Offline Sync Queue", "Object Storage"],
    metrics: [
      { label: "Validasi Surat Jalan", value: "3x lebih cepat" },
      { label: "Dokumen Hilang", value: "0 kasus" },
      { label: "Lokasi Proyek Terhubung", value: "28 titik" },
    ],
  },
];
