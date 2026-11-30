import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => "https://monolith.example" }));

import {
  extractJsonObject,
  generateModelPlan,
  isFreeModel,
  isPlannerConfigured,
  PlannerBusyError,
  PlannerConfigError,
  PlannerOutputError,
  PlannerProviderError,
} from "./planner";

const input = {
  idea: "A small site that helps campus coding clubs publish events.",
  audience: null,
  durationWeeks: 4,
  constraints: null,
};

const validPlan = {
  projectName: "Club events site",
  projectDescription: "Publish events and track attendance.",
  milestones: [
    { title: "Events page live", description: "", targetOffsetDays: 10 },
    { title: "Attendance tracking live", description: "", targetOffsetDays: 25 },
  ],
  tasks: [
    { title: "Design the event model", description: "", priority: "high", dueOffsetDays: 3 },
    { title: "Build the events page", description: "", priority: "medium", dueOffsetDays: 10 },
    { title: "Add attendance check-in", description: "", priority: "medium", dueOffsetDays: 20 },
  ],
};

function completion(content: string, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function configure(model?: string) {
  vi.stubEnv("PLANNER_AI_API_KEY", "test-key");
  if (model) vi.stubEnv("PLANNER_AI_MODEL", model);
}

function bodyOf(call: unknown[]) {
  return JSON.parse(String((call[1] as RequestInit).body));
}

describe("free-model guard", () => {
  it("allows only free models on OpenRouter", () => {
    const base = "https://openrouter.ai/api/v1";
    expect(isFreeModel("openrouter/free", base)).toBe(true);
    expect(isFreeModel("google/gemma-4-31b-it:free", base)).toBe(true);
    expect(isFreeModel("openai/gpt-4.1", base)).toBe(false);
    expect(isFreeModel("anthropic/claude-sonnet", base)).toBe(false);
  });

  it("treats a list of only paid models as not configured and never calls them", async () => {
    configure("openai/gpt-4.1,anthropic/claude-sonnet");
    expect(isPlannerConfigured()).toBe(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).rejects.toBeInstanceOf(PlannerConfigError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("drops a paid model from a mixed list and still uses the free ones", async () => {
    configure("openai/gpt-4.1,vendor/some-model:free");
    const fetchMock = vi.fn().mockImplementation(async () => completion(JSON.stringify(validPlan)));
    vi.stubGlobal("fetch", fetchMock);
    await generateModelPlan(input);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(bodyOf(fetchMock.mock.calls[0]).model).toBe("vendor/some-model:free");
  });
});

describe("configuration", () => {
  it("is off without a key or with a placeholder key", () => {
    expect(isPlannerConfigured()).toBe(false);
    vi.stubEnv("PLANNER_AI_API_KEY", "placeholder");
    expect(isPlannerConfigured()).toBe(false);
  });

  it("is on with a key, calls the default OpenRouter endpoint, and starts with a free model", async () => {
    configure();
    expect(isPlannerConfigured()).toBe(true);
    const fetchMock = vi.fn().mockImplementation(async () => completion(JSON.stringify(validPlan)));
    vi.stubGlobal("fetch", fetchMock);
    await generateModelPlan(input);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(bodyOf(fetchMock.mock.calls[0]).model.endsWith(":free")).toBe(true);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });
});

describe("generateModelPlan", () => {
  it("returns a validated plan", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => completion(JSON.stringify(validPlan))));
    await expect(generateModelPlan(input)).resolves.toMatchObject({ projectName: "Club events site" });
  });

  it("accepts JSON wrapped in prose or code fences", async () => {
    configure();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => completion("Here you go:\n```json\n" + JSON.stringify(validPlan) + "\n```")),
    );
    await expect(generateModelPlan(input)).resolves.toMatchObject({ projectName: "Club events site" });
  });

  it("falls back to the next model when the first returns unusable output", async () => {
    configure("model-a:free,model-b:free");
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () => completion("not json at all"))
      .mockImplementationOnce(async () => completion(JSON.stringify(validPlan)));
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).resolves.toMatchObject({ projectName: "Club events site" });
    expect(bodyOf(fetchMock.mock.calls[0]).model).toBe("model-a:free");
    expect(bodyOf(fetchMock.mock.calls[1]).model).toBe("model-b:free");
  });

  it("falls back when a model is rate limited upstream", async () => {
    configure("model-a:free,model-b:free");
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () =>
        new Response(JSON.stringify({ error: { message: "model-a:free is temporarily rate-limited upstream" } }), { status: 429 }),
      )
      .mockImplementationOnce(async () => completion(JSON.stringify(validPlan)));
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).resolves.toMatchObject({ projectName: "Club events site" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops immediately on a daily account cap instead of trying every model", async () => {
    configure("model-a:free,model-b:free,model-c:free");
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ error: { message: "Rate limit exceeded: free-models-per-day" } }), { status: 429 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).rejects.toBeInstanceOf(PlannerBusyError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never makes more than three requests per generation", async () => {
    configure("a:free,b:free,c:free,d:free,e:free");
    const fetchMock = vi.fn().mockImplementation(async () => completion("nope"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).rejects.toBeInstanceOf(PlannerOutputError);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("fails with an output error when every model returns an invalid plan", async () => {
    configure("a:free,b:free");
    const fetchMock = vi.fn().mockImplementation(async () => completion(JSON.stringify({ projectName: "x" })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(generateModelPlan(input)).rejects.toBeInstanceOf(PlannerOutputError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an HTTP error", () => Promise.resolve(new Response("{}", { status: 500 }))],
    ["a network failure", () => Promise.reject(new Error("network"))],
  ])("maps %s to a provider error", async (_name, impl) => {
    configure("a:free");
    vi.stubGlobal("fetch", vi.fn().mockImplementation(impl));
    await expect(generateModelPlan(input)).rejects.toBeInstanceOf(PlannerProviderError);
  });
});

describe("extractJsonObject", () => {
  it("throws on text without an object", () => {
    expect(() => extractJsonObject("no braces here")).toThrow(PlannerOutputError);
  });
});
