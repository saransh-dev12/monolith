import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

test("recovery pages remain usable on a narrow screen without a session", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.goto("/reset-password");
  await expect(page.getByRole("heading", { name: "Reset link unavailable" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Request another link" })).toBeVisible();
  await page.goto("/auth/callback?code=invalid&next=/reset-password");
  await expect(page).toHaveURL(/\/login\?error=callback/);
  await page.goto("/reset-password");
  await expect(page.getByRole("heading", { name: "Reset link unavailable" })).toBeVisible();
});

test("a recovery email lets a user set a new password", async ({ page }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const base = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
  const localConfigured = url === "http://127.0.0.1:54321" && Boolean(key) && ["localhost", "127.0.0.1"].includes(base.hostname);
  if (!localConfigured && process.env.CI) throw new Error("Recovery test requires local Supabase configuration in CI");
  test.skip(!localConfigured, "Requires the local Supabase stack and local service role key");
  const admin = createClient(url!, key!, { auth: { persistSession: false } });
  const email = `recovery-${randomUUID()}@example.com`;
  const created = await admin.auth.admin.createUser({ email, password: "local-old-password-123", email_confirm: true });
  if (created.error || !created.data.user) throw new Error("Could not create local recovery fixture");
  try {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("status")).toContainText("If an account exists");
    let messageId: string | undefined;
    await expect.poll(async () => {
      const response = await fetch("http://127.0.0.1:54324/api/v1/messages");
      const data = await response.json();
      messageId = data.messages?.find((message: { To?: { Address: string }[] }) => message.To?.some((recipient) => recipient.Address === email))?.ID;
      return Boolean(messageId);
    }).toBe(true);
    const message = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${messageId}`)).json();
    const link = (message.Text || message.HTML as string).match(/https?:\/\/[^\s<>"']+/g)?.find((candidate: string) => candidate.includes("/verify?"));
    if (!link) throw new Error("Recovery email did not contain a verification link");
    await page.goto(link.replace(/&amp;/g, "&"));
    await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
    await page.getByLabel("New password").fill("local-new-password-456");
    await page.getByLabel("Confirm password").fill("local-new-password-456");
    await page.getByRole("button", { name: "Update password" }).click();
    await page.waitForURL("**/login?passwordReset=1");
    await page.goto(link.replace(/&amp;/g, "&"));
    await page.goto("/reset-password");
    await expect(page.getByRole("heading", { name: "Reset link unavailable" })).toBeVisible();
    const loginClient = createClient(url!, key!, { auth: { persistSession: false } });
    const login = await loginClient.auth.signInWithPassword({ email, password: "local-new-password-456" });
    expect(login.error).toBeNull();
  } finally {
    const removed = await admin.auth.admin.deleteUser(created.data.user.id);
    if (removed.error) throw new Error("Could not remove local recovery fixture");
  }
});
