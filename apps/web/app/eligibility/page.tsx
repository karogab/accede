import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { EligibilityView } from "@/components/eligibility/EligibilityView";

export default function EligibilityPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Access check"
        title="Eligibility & legal"
        description="Set your profile, review eligibility, and accept required legal documents."
      />
      <EligibilityView />
    </PageShell>
  );
}
