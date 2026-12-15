import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type {
  BudgetPreference,
  FeatureComplexity,
  ProjectStatus,
  ProjectType,
} from "@/types/database";

export const STUDIO_MIN_PRICE_IDR = 300_000;
export const STUDIO_MAX_PRICE_IDR = 10_000_000;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIDR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Rp 0";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website Bisnis",
  web_app: "Web App Custom",
  mobile_app: "Aplikasi Mobile",
  other: "Sistem Khusus",
};

export const BUDGET_PREFERENCE_LABELS: Record<BudgetPreference, string> = {
  hemat_gratis: "Jalur Hemat / Infrastruktur Gratis (Rp 300 rb – Rp 1,5 jt)",
  standar_bisnis: "Jalur Bisnis Siap Pakai (Rp 1,5 jt – Rp 5 jt)",
  maksimal_custom: "Jalur Sistem Kompleks / Maksimal (Rp 5 jt – Rp 10 jt)",
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; shortCode: string; tone: "neutral" | "accent" | "success" | "danger" | "warning" }
> = {
  pending_review: {
    label: "Menunggu Tinjauan",
    shortCode: "REV-01",
    tone: "warning",
  },
  approved_waiting_client: {
    label: "Penawaran Dikirim",
    shortCode: "OFF-02",
    tone: "accent",
  },
  in_progress: {
    label: "Dalam Pengerjaan",
    shortCode: "DEV-03",
    tone: "accent",
  },
  completed: {
    label: "Selesai",
    shortCode: "DON-04",
    tone: "success",
  },
  rejected: {
    label: "Dibatalkan / Ditolak",
    shortCode: "CLS-00",
    tone: "danger",
  },
};

export const COMPLEXITY_LABELS: Record<FeatureComplexity, string> = {
  Low: "Ringan",
  Medium: "Menengah",
  High: "Kompleks",
};

export const DRAFT_STORAGE_KEY = "sumbu_kode_project_draft_v1";
