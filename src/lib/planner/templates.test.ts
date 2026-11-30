import { describe, expect, it } from "vitest";

import { planTemplateSchema } from "@/lib/planner/template-schema";
import {
  buildTemplatePlan,
  getPlanTemplate,
  PLAN_TEMPLATES,
} from "@/lib/planner/templates";
import { plannerConfirmationSchema } from "@/lib/validation/schemas";

describe("plan templates", () => {
  it("has unique ids", () => {
    const ids = PLAN_TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(PLAN_TEMPLATES.map((template) => [template.id, template] as const))(
    "%s satisfies the template schema",
    (_id, template) => {
      expect(planTemplateSchema.safeParse(template.plan).success).toBe(true);
    },
  );

  it.each(PLAN_TEMPLATES.map((template) => [template.id, template] as const))(
    "%s builds a preview the confirm route would accept",
    (_id, template) => {
      const preview = buildTemplatePlan(template, "2026-12-01");
      expect(plannerConfirmationSchema.safeParse(preview).success).toBe(true);
    },
  );

  it.each(PLAN_TEMPLATES.map((template) => [template.id, template] as const))(
    "%s keeps every date inside its stated horizon",
    (_id, template) => {
      const horizonDays = template.horizonWeeks * 7;
      const offsets = [
        ...template.plan.milestones.map((milestone) => milestone.targetOffsetDays),
        ...template.plan.tasks.map((task) => task.dueOffsetDays),
      ];
      for (const offset of offsets) {
        expect(offset).toBeGreaterThanOrEqual(0);
        expect(offset).toBeLessThanOrEqual(horizonDays);
      }
    },
  );

  it("finds a template by id and returns undefined for unknown ids", () => {
    expect(getPlanTemplate("portfolio-site")?.label).toContain("portfolio");
    expect(getPlanTemplate("nope")).toBeUndefined();
  });
});
