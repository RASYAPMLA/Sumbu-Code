"use server";

import {
  runEstimateProjectWithAI,
  runExpandClientIdea,
} from "@/lib/ai-estimator";
import type {
  BudgetPreference,
  ProjectAIBreakdown,
  ProjectType,
} from "@/types/database";

export async function expandClientIdeaWithAI(
  shortIdea: string,
  projectType: ProjectType
): Promise<
  | { ok: true; expandedText: string; source: string }
  | { ok: false; error: string }
> {
  return runExpandClientIdea(shortIdea, projectType);
}

export async function estimateProjectWithAI(
  projectType: ProjectType,
  description: string,
  budgetPreference: BudgetPreference = "standar_bisnis"
): Promise<
  | { ok: true; data: ProjectAIBreakdown }
  | { ok: false; error: string }
> {
  return runEstimateProjectWithAI(projectType, description, budgetPreference);
}
