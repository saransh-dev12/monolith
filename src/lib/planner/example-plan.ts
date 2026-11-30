import type { ModelPlan } from "@/lib/ai/plan-schema";
import { buildPlannerPreview } from "@/lib/planner/transform";
import type { PlannerPreview } from "@/lib/validation/schemas";

/**
 * A fixed, hand-written plan shown when AI generation is not configured.
 * It is not model output, and the UI labels it as an example. It exists so
 * the review, edit and save flow can be tried without a provider key.
 */
export const EXAMPLE_MODEL_PLAN: ModelPlan = {
  projectName: "Example: launch a small portfolio site",
  projectDescription:
    "A four-week example plan: ship a three-page portfolio with two case studies, then test it on a phone and share it.",
  milestones: [
    {
      title: "Content and structure agreed",
      description: "Pages, copy outline and the two case studies are decided.",
      targetOffsetDays: 7,
    },
    {
      title: "First version live",
      description: "Pages are built and deployed to a preview URL.",
      targetOffsetDays: 18,
    },
    {
      title: "Reviewed and shared",
      description: "Feedback is applied and the link is shared publicly.",
      targetOffsetDays: 28,
    },
  ],
  tasks: [
    {
      title: "Write the one-paragraph introduction",
      description: "Keep it under 80 words and name one concrete result.",
      priority: "high",
      dueOffsetDays: 3,
    },
    {
      title: "Outline both case studies",
      description: "Problem, what was built, outcome, and what to improve.",
      priority: "high",
      dueOffsetDays: 7,
    },
    {
      title: "Build the home and project pages",
      description: "Responsive layout; check at 360px and 1280px widths.",
      priority: "medium",
      dueOffsetDays: 14,
    },
    {
      title: "Deploy a preview and fix broken links",
      description: "",
      priority: "medium",
      dueOffsetDays: 18,
    },
    {
      title: "Ask two people to review on their phones",
      description: "Collect notes on anything unclear or slow.",
      priority: "low",
      dueOffsetDays: 24,
    },
    {
      title: "Apply feedback and publish",
      description: "",
      priority: "medium",
      dueOffsetDays: 28,
    },
  ],
};

export function buildExamplePlan(todayIso: string): PlannerPreview {
  return buildPlannerPreview(EXAMPLE_MODEL_PLAN, todayIso);
}
