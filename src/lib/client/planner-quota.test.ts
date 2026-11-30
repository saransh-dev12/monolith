import { expect, it } from "vitest";
import { quotaFromError } from "./planner-quota";

it("updates quota only from a valid quota-exhausted response", () => {
  const details = { code: "quota_exceeded", quota: { used: 5, limit: 5, remaining: 0 } };
  expect(quotaFromError(429, details)).toEqual(details.quota);
  expect(quotaFromError(500, details)).toBeNull();
  expect(quotaFromError(429, { ...details, quota: { ...details.quota, remaining: -1 } })).toBeNull();
  expect(quotaFromError(429, { code: "other", quota: details.quota })).toBeNull();
});
