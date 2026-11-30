import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  getSupabaseConfig: () => ({ url: "https://supabase.example", publishableKey: "public-test-key" }),
}));

import { GET } from "./route";

afterEach(() => vi.unstubAllGlobals());

function routeFetch(handlers: { auth: () => Promise<Response>; db: () => Promise<Response> }) {
  return vi.fn((input: string) =>
    String(input).includes("/auth/v1/health") ? handlers.auth() : handlers.db(),
  );
}

describe("health endpoint", () => {
  it("is ok only when auth and a real database query both succeed", async () => {
    const fetchMock = routeFetch({
      auth: async () => new Response("{}", { status: 200 }),
      db: async () => new Response("[]", { status: 200 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", auth: "reachable", database: "reachable" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls).toContain("https://supabase.example/auth/v1/health");
    expect(urls).toContain("https://supabase.example/rest/v1/projects?select=id&limit=1");
  });

  it("treats Postgres permission denied (42501) as a live database", async () => {
    vi.stubGlobal(
      "fetch",
      routeFetch({
        auth: async () => new Response("{}", { status: 200 }),
        db: async () =>
          new Response(JSON.stringify({ code: "42501", message: "permission denied for table projects" }), { status: 401 }),
      }),
    );

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", database: "reachable" });
  });

  it("does not treat a PostgREST connection error as a live database", async () => {
    vi.stubGlobal(
      "fetch",
      routeFetch({
        auth: async () => new Response("{}", { status: 200 }),
        db: async () =>
          new Response(JSON.stringify({ code: "PGRST000", message: "Could not connect to the database" }), { status: 503 }),
      }),
    );

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "degraded", database: "unreachable" });
  });

  it("does not accept an unrelated 401 as a live database", async () => {
    vi.stubGlobal(
      "fetch",
      routeFetch({
        auth: async () => new Response("{}", { status: 200 }),
        db: async () => new Response(JSON.stringify({ message: "Invalid API key" }), { status: 401 }),
      }),
    );

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ database: "unreachable" });
  });

  it("detects a database outage even when auth is healthy", async () => {
    vi.stubGlobal(
      "fetch",
      routeFetch({
        auth: async () => new Response("{}", { status: 200 }),
        db: async () => new Response(null, { status: 503 }),
      }),
    );

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "degraded", auth: "reachable", database: "unreachable" });
  });

  it("detects an auth outage even when the database is healthy", async () => {
    vi.stubGlobal(
      "fetch",
      routeFetch({
        auth: async () => new Response(null, { status: 502 }),
        db: async () => new Response("[]", { status: 200 }),
      }),
    );

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "degraded", auth: "unreachable", database: "reachable" });
  });

  it("reports both unreachable on network failure or timeout", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "degraded", auth: "unreachable", database: "unreachable" });
  });
});
