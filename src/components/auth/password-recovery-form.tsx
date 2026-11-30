"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthState } from "@/lib/auth/state";

export function PasswordRecoveryForm({ mode, action }: { mode: "request" | "update"; action: (state: AuthState, data: FormData) => Promise<AuthState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const request = mode === "request";
  return <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
    <h1 className="font-brand text-3xl font-semibold">{request ? "Reset your password" : "Choose a new password"}</h1>
    <p className="mt-2 text-sm leading-6 text-muted-foreground">{request ? "Enter your email and open the reset link in this browser." : "Use at least 8 characters for your new password."}</p>
    <form action={formAction} className="mt-6 space-y-4">
      {request ? <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="email" maxLength={254} required className="h-12" /></div> : <>
        <div className="space-y-2"><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className="h-12" /></div>
        <div className="space-y-2"><Label htmlFor="confirmPassword">Confirm password</Label><Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className="h-12" /></div>
      </>}
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.message && <p role="status" className="text-sm text-muted-foreground">{state.message}</p>}
      <Button type="submit" className="h-12 w-full" disabled={pending}>{pending ? "Please wait…" : request ? "Send reset link" : "Update password"}</Button>
    </form>
    <Link href="/login" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Back to sign in</Link>
  </div>;
}
