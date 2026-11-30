import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";
import { requestPasswordResetAction } from "@/lib/auth/actions";

export const metadata = { title: "Reset password · Monolith" };

export default function ForgotPasswordPage() {
  return <PasswordRecoveryForm mode="request" action={requestPasswordResetAction} />;
}
