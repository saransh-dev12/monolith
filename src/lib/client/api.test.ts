import { afterEach, expect, it, vi } from "vitest";
import { apiRequest } from "./api";

afterEach(() => vi.unstubAllGlobals());

it("preserves quota details on a rejected request", async () => {
  const details = { error: "Daily limit reached", code: "quota_exceeded", quota: { used: 5, limit: 5, remaining: 0 } };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(details), { status: 429 })));
  expect(await apiRequest("/api/planner/generate", "POST", {})).toMatchObject({ ok: false, status: 429, message: details.error, details });
});
