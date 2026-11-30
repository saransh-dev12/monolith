import { describe, expect, it, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({
  createClient: vi.fn(() => {
    throw new Error("The database must not be queried for a malformed id.");
  }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient }));

import { getProjectDetail } from "./projects";

describe("getProjectDetail", () => {
  it.each(["new", "123", "not-a-uuid", "' or 1=1 --"])(
    "returns null without a database call for %s",
    async (id) => {
      await expect(getProjectDetail(id)).resolves.toBeNull();
      expect(createClient).not.toHaveBeenCalled();
    },
  );
});
