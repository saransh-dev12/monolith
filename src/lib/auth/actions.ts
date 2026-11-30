"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { safeNextPath } from "@/lib/auth/safe-next-path";
import { getSiteUrl } from "@/lib/env";
import type { AuthState } from "@/lib/auth/state";
import { createAdminClient } from "@/lib/supabase/admin-server";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z.email("Enter a valid email address.").trim().max(254);
const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

function authErrorMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) {
    return "Email or password is incorrect.";
  }

  if (/email not confirmed/i.test(message)) {
    return "Confirm your email address before signing in.";
  }

  if (/already registered|already exists/i.test(message)) {
    return "An account with that email already exists.";
  }

  if (/rate limit|too many/i.test(message)) {
    return "Too many attempts. Wait a moment and try again.";
  }

  return "We could not complete that request. Try again.";
}

export async function signInAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get("email"));
  const password = z
    .string()
    .min(1, "Enter your password.")
    .safeParse(formData.get("password"));

  if (!email.success) {
    return { error: email.error.issues[0]?.message };
  }

  if (!password.success) {
    return { error: password.error.issues[0]?.message };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.data,
      password: password.data,
    });

    if (error) return { error: authErrorMessage(error.message) };
  } catch {
    return { error: "Sign in is temporarily unavailable. Please try again later." };
  }

  const destination = safeNextPath(formData.get("next"));

  redirect(destination);
}

export async function signUpAction(
  _previousState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const displayName = z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Use 80 characters or fewer.")
    .safeParse(formData.get("displayName"));
  const email = emailSchema.safeParse(formData.get("email"));
  const password = passwordSchema.safeParse(formData.get("password"));

  if (!displayName.success) {
    return { error: displayName.error.issues[0]?.message };
  }

  if (!email.success) {
    return { error: email.error.issues[0]?.message };
  }

  if (!password.success) {
    return { error: password.error.issues[0]?.message };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.data,
      password: password.data,
      options: {
        data: { display_name: displayName.data },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/app`,
      },
    });

    if (error) return { error: authErrorMessage(error.message) };
    if (!data.session) {
      return {
        message: "Check your inbox to confirm your email, then sign in to open the workspace.",
      };
    }
  } catch {
    return { error: "Account creation is temporarily unavailable. Please try again later." };
  }

  redirect("/app");
}

export async function signOutAction() {
  let failed = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  if (failed) redirect("/app?signOutFailed=1");
  redirect("/login");
}

export async function requestPasswordResetAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { error: email.error.issues[0]?.message };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
    });
    if (error) return { error: "Unable to send the link right now. Please try again later." };
    return { message: "If an account exists for that email, a reset link is on its way." };
  } catch {
    return { error: "Unable to send the link right now. Please try again later." };
  }
}

export async function updatePasswordAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { error: password.error.issues[0]?.message };
  if (password.data !== formData.get("confirmPassword")) return { error: "Passwords do not match." };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { error: "Your reset link has expired. Request another link." };
    const { error: updateError } = await supabase.auth.updateUser({ password: password.data });
    if (updateError) return { error: "Unable to update your password. Request a new link and try again." };
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) return { message: "Your password was updated, but sign-out failed. Please sign out manually." };
    } catch {
      return { message: "Your password was updated, but sign-out failed. Please sign out manually." };
    }
  } catch {
    return { error: "Unable to update your password. Please try again later." };
  }
  redirect("/login?passwordReset=1");
}

export async function deleteAccountAction() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/login");
  }

  // Deleting the auth user cascades to profiles, projects, tasks, and
  // milestones through the schema's on-delete-cascade foreign keys. RLS
  // never sees the account again because the identity no longer exists.
  try {
    const admin = createAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
    if (deleteError) {
      redirect("/app?accountDeleteFailed=1");
    }
  } catch {
    redirect("/app?accountDeleteFailed=1");
  }

  await supabase.auth.signOut();
  redirect("/login?deleted=1");
}
