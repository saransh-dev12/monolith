import Link from "next/link";
import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";
import { updatePasswordAction } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Choose a new password · Monolith" };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8"><h1 className="font-brand text-3xl">Reset link unavailable</h1><p className="mt-3 text-sm text-muted-foreground">The link has expired or is invalid.</p><Link href="/forgot-password" className="mt-6 inline-block text-sm underline underline-offset-4">Request another link</Link></div>;
  return <PasswordRecoveryForm mode="update" action={updatePasswordAction} />;
}
