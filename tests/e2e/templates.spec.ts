import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

function localClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url !== "http://127.0.0.1:54321" || !key) throw new Error("Local Supabase required");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/app");
}

test("a malformed project id shows the not-found page, not a generic error", async ({ page }) => {
  await signIn(page, "demo@monolith.local", "monolith-demo");
  // The workspace streams a loading shell first, so the HTTP status is already
  // 200 when notFound() runs. What users see is what matters here.
  await page.goto("/app/projects/new");
  await expect(page.getByRole("heading", { name: "Project not found" })).toBeVisible();
  await expect(page.getByText("This view could not load")).toHaveCount(0);
});

test("a template can be chosen, reviewed, edited and saved as a project", async ({ page }) => {
  const client = localClient();
  const auth = await client.auth.signInWithPassword({ email: "demo@monolith.local", password: "monolith-demo" });
  if (auth.error) throw new Error("Could not sign in local fixture user");
  let projectId: string | undefined;
  try {
    await signIn(page, "demo@monolith.local", "monolith-demo");
    await page.goto("/app/planner");
    await expect(page.getByRole("heading", { name: "Start from a template" })).toBeVisible();
    // With no provider key, drafting is off and the page says so; templates still work.
    await expect(page.getByText("AI drafting is not enabled on this deployment")).toBeVisible();
    await expect(page.getByRole("button", { name: "Generate draft" })).toHaveCount(0);

    await page.getByRole("button", { name: /Prepare for an exam in three weeks/ }).click();
    await expect(page.getByText("Template: Prepare for an exam in three weeks")).toBeVisible();

    await page.getByRole("button", { name: "Confirm and save" }).click();
    await page.getByRole("button", { name: "Save plan" }).click();
    await page.waitForURL("**/app/projects/*");
    projectId = page.url().split("/").pop();
    await expect(page.getByRole("heading", { name: "Exam preparation sprint" })).toBeVisible();
  } finally {
    if (projectId) await client.from("projects").delete().eq("id", projectId);
  }
});

test("an empty account can start from a sample project in one click, once", async ({ page }) => {
  const client = localClient();
  const email = `sample-${randomUUID()}@monolith.local`;
  const password = "sample-pass-1234";
  const signUp = await client.auth.signUp({ email, password });
  if (signUp.error) throw new Error(`Could not create fixture user: ${signUp.error.message}`);
  try {
    await signIn(page, email, password);
    await expect(page.getByRole("heading", { name: "No projects yet" })).toBeVisible();

    const button = page.getByRole("button", { name: "Or start from a sample project" });
    await button.dblclick();
    await page.waitForURL("**/app/projects/*");
    await expect(page.getByRole("heading", { name: "Launch a small portfolio site" })).toBeVisible();

    const authed = await client.auth.signInWithPassword({ email, password });
    if (authed.error) throw new Error("Could not sign in fixture user");
    const projects = await client.from("projects").select("id,name");
    expect(projects.error).toBeNull();
    expect(projects.data).toHaveLength(1);
  } finally {
    await client.auth.signInWithPassword({ email, password });
    await client.from("projects").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  }
});

test("planner dates are spelled out so they cannot be misread", async ({ page }) => {
  await signIn(page, "demo@monolith.local", "monolith-demo");
  await page.goto("/app/planner");
  await page.getByRole("button", { name: /Prepare for an exam in three weeks/ }).click();
  const target = page.getByLabel("Target").first();
  await target.fill("2026-12-09");
  await expect(page.getByText("Dec 9, 2026").first()).toBeVisible();
});

test("toasts appear at the bottom and do not cover the header actions", async ({ page }) => {
  await signIn(page, "demo@monolith.local", "monolith-demo");
  await page.goto("/app/planner");
  await page.getByRole("button", { name: /Organise a small event/ }).click();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await page.getByRole("button", { name: "Save plan" }).click();
  const toast = page.locator("[data-sonner-toast]").first();
  await toast.waitFor();
  const [t, header] = await Promise.all([
    toast.boundingBox(),
    page.getByRole("button", { name: "New project" }).boundingBox(),
  ]);
  expect(t && header && t.y > header.y + header.height).toBe(true);
  // Clean up the project this check created.
  await page.waitForURL("**/app/projects/*");
  const id = page.url().split("/").pop();
  const client = localClient();
  await client.auth.signInWithPassword({ email: "demo@monolith.local", password: "monolith-demo" });
  if (id) await client.from("projects").delete().eq("id", id);
});

test.describe("phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the current tab is scrolled fully into view in the top navigation", async ({ page }) => {
    await signIn(page, "demo@monolith.local", "monolith-demo");
    for (const [path, name] of [["/app/board", "Board"], ["/app/planner", "Planner"], ["/app/projects?archived=1", "Archived"]] as const) {
      await page.goto(path);
      const link = page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name, exact: true });
      await link.waitFor();
      await expect
        .poll(async () => {
          const box = await link.boundingBox();
          return box ? box.x >= 0 && box.x + box.width <= 390 : false;
        })
        .toBe(true);
    }
  });
});
