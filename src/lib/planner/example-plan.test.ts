import { describe, expect, it } from "vitest";

import { modelPlanSchema } from "@/lib/ai/plan-schema";
import { EXAMPLE_MODEL_PLAN, buildExamplePlan } from "@/lib/planner/example-plan";
import { plannerConfirmationSchema } from "@/lib/validation/schemas";

describe("example plan", () => {
  it("satisfies the same schema as model output", () => {
    expect(modelPlanSchema.safeParse(EXAMPLE_MODEL_PLAN).success).toBe(true);
  });

  it("builds a preview the confirm route would accept", () => {
    const preview = buildExamplePlan("2026-12-01");
    expect(plannerConfirmationSchema.safeParse(preview).success).toBe(true);
  });

  it("dates every item relative to today and inside the horizon", () => {
    const preview = buildExamplePlan("2026-12-01");
    const dates = [
      ...preview.milestones.map((milestone) => milestone.targetDate),
      ...preview.tasks.map((task) => task.dueDate),
    ];
    for (const date of dates) {
      expect(date).not.toBeNull();
      expect(String(date) >= "2026-12-01").toBe(true);
      expect(String(date) <= "2026-12-29").toBe(true);
    }
  });
});
