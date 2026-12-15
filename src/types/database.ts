export type ProfileRole = "client" | "admin";

export type ProjectType = "website" | "mobile_app" | "web_app" | "other";

export type BudgetPreference =
  | "hemat_gratis"
  | "standar_bisnis"
  | "maksimal_custom";

export type FeasibilityStatus =
  | "optimal"
  | "adjusted_for_budget"
  | "over_budget_mvp_recommended";

export type FeatureInclusionStatus =
  | "Termasuk"
  | "Disederhanakan"
  | "Ditunda ke Fase 2";

export type ProjectStatus =
  | "pending_review"
  | "approved_waiting_client"
  | "in_progress"
  | "completed"
  | "rejected";

export type FeatureComplexity = "Low" | "Medium" | "High";

export interface FeatureBreakdownItem {
  feature: string;
  description: string;
  complexity: FeatureComplexity;
  estimated_cost_idr?: number;
  inclusion_status?: FeatureInclusionStatus;
}

export interface InfrastructurePlan {
  tier_label: string;
  monthly_hosting_cost: string;
  recommended_services: string[];
}

export interface ProjectAIBreakdown {
  estimated_price_idr: number;
  unfiltered_market_estimate_idr?: number;
  feasibility_status?: FeasibilityStatus;
  estimated_days: number;
  budget_preference?: BudgetPreference;
  infrastructure_plan?: InfrastructurePlan;
  recommended_tech_stack: string[];
  feature_breakdown: FeatureBreakdownItem[];
  summary: string;
  technical_advice?: string;
  estimation_source?: "groq-primary" | "groq-backup" | "gemini" | "local-calculator";
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: ProfileRole;
  created_at: string;
}

export interface Project {
  id: string;
  client_id: string;
  title: string;
  project_type: ProjectType;
  description: string;
  ai_estimated_price: number;
  final_price: number | null;
  ai_breakdown: ProjectAIBreakdown | null;
  status: ProjectStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithClient extends Project {
  profiles?: Pick<Profile, "id" | "email" | "full_name" | "avatar_url"> | null;
}

export interface ProjectDraft {
  title: string;
  project_type: ProjectType;
  budget_preference?: BudgetPreference;
  description: string;
  estimation: ProjectAIBreakdown | null;
  savedAt: string;
}
