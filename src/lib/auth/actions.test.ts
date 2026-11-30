import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  resetPassword: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/supabase/admin-server", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => "https://monolith.example" }));

import { requestPasswordResetAction, signInAction, signOutAction, signUpAction, updatePasswordAction } from "./actions";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("authentication actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createClient.mockResolvedValue({ auth: { signInWithPassword: mocks.signIn, signUp: mocks.signUp, resetPasswordForEmail: mocks.resetPassword, getUser: mocks.getUser, updateUser: mocks.updateUser, signOut: mocks.signOut } });
  });

  it("signs in and only redirects to a safe local destination", async () => {
    mocks.signIn.mockResolvedValue({ error: null });
    await expect(signInAction({}, form({ email: "user@example.com", password: "password", next: "//attacker.example" }))).rejects.toThrow("redirect:/app");
    expect(mocks.signIn).toHaveBeenCalledWith({ email: "user@example.com", password: "password" });
  });

  it("returns an actionable error without exposing service details", async () => {
    mocks.signIn.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    await expect(signInAction({}, form({ email: "user@example.com", password: "wrong" }))).resolves.toEqual({ error: "Email or password is incorrect." });
    mocks.createClient.mockRejectedValue(new Error("secret service detail"));
    await expect(signInAction({}, form({ email: "user@example.com", password: "wrong" }))).resolves.toEqual({ error: "Sign in is temporarily unavailable. Please try again later." });
  });

  it("requires email confirmation when sign-up has no session", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const result = await signUpAction({}, form({ displayName: "Ada", email: "ada@example.com", password: "password" }));
    expect(result.message).toMatch(/confirm your email/i);
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({ options: expect.objectContaining({ emailRedirectTo: "https://monolith.example/auth/callback?next=/app" }) }));
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects immediately when sign-up creates a session", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(signUpAction({}, form({ displayName: "Ada", email: "ada@example.com", password: "password" }))).rejects.toThrow("redirect:/app");
  });

  it("sends a recovery request with an account-neutral response", async () => {
    mocks.resetPassword.mockResolvedValue({ error: null });
    expect(await requestPasswordResetAction({}, form({ email: "user@example.com" }))).toEqual({ message: expect.stringContaining("If an account exists") });
    expect(mocks.resetPassword).toHaveBeenCalledWith("user@example.com", { redirectTo: "https://monolith.example/auth/callback?next=/reset-password" });
  });

  it("requires matching valid passwords and a verified session", async () => {
    expect(await updatePasswordAction({}, form({ password: "password1", confirmPassword: "password2" }))).toEqual({ error: "Passwords do not match." });
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await updatePasswordAction({}, form({ password: "password1", confirmPassword: "password1" }))).toEqual({ error: expect.stringContaining("expired") });
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("updates a verified user's password and signs out", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user" } }, error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.signOut.mockResolvedValue({ error: null });
    await expect(updatePasswordAction({}, form({ password: "password1", confirmPassword: "password1" }))).rejects.toThrow("redirect:/login?passwordReset=1");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "password1" });
    expect(mocks.signOut).toHaveBeenCalled();
  });

  it("does not report a failed password update when sign-out fails after the update", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "user" } }, error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.signOut.mockResolvedValue({ error: { message: "failure" } });
    expect(await updatePasswordAction({}, form({ password: "password1", confirmPassword: "password1" }))).toEqual({ message: expect.stringContaining("password was updated, but sign-out failed") });
  });

  it("does not claim a user was signed out when sign-out fails", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "failure" } });
    await expect(signOutAction()).rejects.toThrow("redirect:/app?signOutFailed=1");
    mocks.signOut.mockRejectedValue(new Error("network failure"));
    await expect(signOutAction()).rejects.toThrow("redirect:/app?signOutFailed=1");
  });
});
