import { z } from "zod";

const quotaErrorSchema = z.object({
  code: z.literal("quota_exceeded"),
  quota: z.object({ used: z.number().int().nonnegative(), limit: z.number().int().nonnegative(), remaining: z.number().int().nonnegative() }),
});

export function quotaFromError(status: number | undefined, details: unknown) {
  if (status !== 429) return null;
  const parsed = quotaErrorSchema.safeParse(details);
  return parsed.success ? parsed.data.quota : null;
}
