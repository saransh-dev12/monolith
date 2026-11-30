"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/client/api";
import { todayIsoDate } from "@/lib/format";
import { buildTemplatePlan, PLAN_TEMPLATES } from "@/lib/planner/templates";

/**
 * Saves the first hand-written plan template as a real project so a new account can
 * see a populated workspace in one click. It uses the same confirm endpoint
 * (and the same idempotency key) as the planner, so a double click or a retry
 * cannot create two projects.
 */
export function SampleProjectButton() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const confirmationId = useRef<string | null>(null);

  async function handleClick() {
    if (saving) return;
    confirmationId.current ??= crypto.randomUUID();
    setSaving(true);

    const result = await apiRequest<{ projectId: string }>(
      "/api/planner/confirm",
      "POST",
      { ...buildTemplatePlan(PLAN_TEMPLATES[0], todayIsoDate()), confirmationId: confirmationId.current },
    );

    if (!result.ok) {
      setSaving(false);
      toast.error(result.message);
      return;
    }

    toast.success("Sample project created.");
    router.push(`/app/projects/${result.data.projectId}`);
  }

  return (
    <Button type="button" variant="outline" className="mt-3" onClick={handleClick} disabled={saving}>
      {saving ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="size-4" aria-hidden="true" />
      )}
      {saving ? "Creating sample" : "Or start from a sample project"}
    </Button>
  );
}
