import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { PayoutListView } from "@/components/payouts/PayoutListView";

export default function PayoutsPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Payouts"
        title="Payout status"
        description="Manual review workflow. No bank automation. Action needed items appear below."
      />
      <PayoutListView />
    </PageShell>
  );
}
