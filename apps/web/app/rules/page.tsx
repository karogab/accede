import { PageShell, PageHeader, SectionContainer } from "@/components/layout/PageShell";
import { Accordion } from "@/components/ui/Accordion";
import { Card, CardBody } from "@/components/ui/Card";

const summaryCards = [
  {
    title: "One UTC draw per day",
    body: "Each calendar day (UTC) has one secret number within a published range.",
  },
  {
    title: "Closest guess wins",
    body: "The valid guess closest to the secret number wins. Absolute delta determines proximity.",
  },
  {
    title: "Tie-break: earliest timestamp",
    body: "If two guesses share the same delta, the earlier server submission wins.",
  },
  {
    title: "Co-winners possible",
    body: "Exact same delta and identical millisecond timestamp can produce co-winners.",
  },
  {
    title: "Attempts",
    body: "One free attempt per day. One optional sponsor attempt where supported.",
  },
  {
    title: "No live leaderboard",
    body: "Rank and delta are never shown during play — only after reveal and compute.",
  },
];

const accordionItems = [
  {
    id: "payout",
    title: "Payout & KYC",
    content:
      "Winners enter a manual payout workflow. KYC review happens before payment. Zero-net payouts (after deductions) do not cascade to the next participant.",
  },
  {
    id: "age",
    title: "Age requirements",
    content:
      "Default minimum age is 18+. Some jurisdictions require 21+. Your profile date of birth and jurisdiction rules determine eligibility.",
  },
  {
    id: "blocked",
    title: "Blocked jurisdictions",
    content:
      "Some countries and regions are blocked or under review. Unsupported regions cannot participate. Official jurisdiction matrix controls — not this summary.",
  },
  {
    id: "legal",
    title: "Official documents",
    content:
      "These rules summarize the product mechanic. Official legal documents (terms, privacy, official rules, payout policy) control participation and payouts.",
  },
];

export default function RulesPage() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Rules"
        title="How Accede works"
        description="Clear summary of the daily challenge. Official legal documents control where they differ."
      />

      <SectionContainer className="pt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {summaryCards.map((card) => (
            <Card key={card.title}>
              <CardBody className="space-y-2">
                <h2 className="font-display text-lg">{card.title}</h2>
                <p className="text-sm leading-relaxed text-content-secondary">
                  {card.body}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </SectionContainer>

      <SectionContainer>
        <Accordion items={accordionItems} />
      </SectionContainer>

      <SectionContainer>
        <Card>
          <CardBody>
            <p className="text-sm text-content-secondary">
              Accede is not approved for real-money public launch. Placeholder legal
              documents and jurisdiction rules may apply in development only. Always
              refer to published official documents for binding terms.
            </p>
          </CardBody>
        </Card>
      </SectionContainer>
    </PageShell>
  );
}
