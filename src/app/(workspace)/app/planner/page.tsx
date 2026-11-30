import { PlannerWorkspace } from "@/components/planner/planner-workspace";
import { PageHeader } from "@/components/shell/page-header";
import { isPlannerConfigured } from "@/lib/ai/planner";
import { requireUser } from "@/lib/auth/session";
import { getPlannerUsage } from "@/lib/data/planner";

export const metadata = {
  title: "Planner · Monolith",
};

export default async function PlannerPage() {
  const user = await requireUser();
  const configured = isPlannerConfigured();
  // Usage is only meaningful when generation is enabled; skip the lookup otherwise.
  const quota = configured
    ? await getPlannerUsage()
    : { used: 0, limit: 0, remaining: 0 };

  return (
    <>
      <PageHeader
        title="Planner"
        description="Draft a plan from an idea, or start from a template. Edit it, then save it as a project."
      />
      <PlannerWorkspace key={user.id} configured={configured} initialQuota={quota} userId={user.id} />
    </>
  );
}
