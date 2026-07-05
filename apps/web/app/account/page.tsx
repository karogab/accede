import { PageShell, PageHeader } from "@/components/layout/PageShell";
import { AccountDashboard } from "@/components/account/AccountDashboard";

export default function AccountPage() {
  return (
    <PageShell narrow>
      <PageHeader
        eyebrow="Account"
        title="Your Accede summary"
        description="Eligibility, today's draw, attempts, guesses, and payout status."
      />
      <AccountDashboard />
    </PageShell>
  );
}
