import { z } from "zod";

import { taskPrioritySchema } from "@/lib/validation/schemas";

/**
 * A hand-written plan template. Dates are expressed as whole-day offsets from
 * the day the template is chosen, so one template works on any date.
 */
export const planTemplateSchema = z.object({
  projectName: z.string().trim().min(1).max(120),
  projectDescription: z.string().trim().max(1200),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().max(400),
        targetOffsetDays: z.number().int().min(0).max(365),
      }),
    )
    .min(2)
    .max(6),
  tasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(400),
        priority: taskPrioritySchema,
        dueOffsetDays: z.number().int().min(0).max(365),
      }),
    )
    .min(3)
    .max(20),
});

export type PlanTemplate = z.infer<typeof planTemplateSchema>;

/** JSON Schema for the same shape, used to ask a model for structured output. */
export const planTemplateJsonSchema = (() => {
  const schema = z.toJSONSchema(planTemplateSchema, {
    target: "draft-7",
  }) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
})();
