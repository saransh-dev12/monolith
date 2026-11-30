import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ user: vi.fn(), reserve: vi.fn(), release: vi.fn(), generate: vi.fn(), configured: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireApiUser: mocks.user }));
vi.mock("@/lib/data/planner", () => ({ reservePlannerGeneration: mocks.reserve, releasePlannerGeneration: mocks.release }));
vi.mock("@/lib/ai/planner", () => ({
  generateModelPlan: mocks.generate,
  isPlannerConfigured: mocks.configured,
  PlannerConfigError: class PlannerConfigError extends Error {},
  PlannerOutputError: class PlannerOutputError extends Error {},
  PlannerProviderError: class PlannerProviderError extends Error {},
}));

import { PlannerOutputError, PlannerProviderError } from "@/lib/ai/planner";
import { POST } from "./route";

const input = { idea: "Build a practical community running club website", durationWeeks: 4, audience: null, constraints: null };
function request(origin = "http://localhost:3000") {
  return new NextRequest("http://localhost:3000/api/planner/generate", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(input) });
}

describe("planner generation route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user.mockResolvedValue({ id: "local-user" });
    mocks.configured.mockReturnValue(true);
    mocks.reserve.mockResolvedValue({ allowed: true, used: 1, limit: 5, remaining: 4, reservationDate: "2026-01-01" });
    mocks.release.mockResolvedValue(undefined);
  });

  it("rejects foreign origins and unauthenticated requests before quota reservation", async () => {
    expect((await POST(request("https://other.example"))).status).toBe(403);
    mocks.user.mockResolvedValue(null);
    expect((await POST(request())).status).toBe(401);
    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("returns the current quota without calling the provider when exhausted", async () => {
    mocks.reserve.mockResolvedValue({ allowed: false, used: 5, limit: 5, remaining: 0 });
    const response = await POST(request());
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "quota_exceeded", quota: { used: 5, limit: 5, remaining: 0 } });
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it.each([PlannerOutputError, PlannerProviderError])("releases a reservation when generation fails", async (Failure) => {
    mocks.generate.mockRejectedValue(new Failure());
    expect((await POST(request())).status).toBe(502);
    expect(mocks.release).toHaveBeenCalledWith("local-user", "2026-01-01");
  });
});
