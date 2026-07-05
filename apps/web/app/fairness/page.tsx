import { PageShell, PageHeader, SectionContainer } from "@/components/layout/PageShell";
import { Stepper } from "@/components/ui/Stepper";
import { Card, CardBody } from "@/components/ui/Card";
import { HashDisplay } from "@/components/ui/HashDisplay";
import { FairnessDemo } from "@/components/fairness/FairnessDemo";

const steps = [
  {
    title: "Hash published",
    description:
      "Before the UTC day begins, Accede commits to a secret number by publishing SHA-256 hash.",
  },
  {
    title: "Day plays out",
    description:
      "Users submit guesses. The secret cannot change after commit — the hash locks it in.",
  },
  {
    title: "Reveal & verify",
    description:
      "After close, secret number and salt publish. Recompute the hash to verify fairness.",
  },
];

export default function FairnessPage() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Transparency"
        title="Commit-reveal fairness"
        description="Proof over promise. This is how Accede makes the daily number verifiable — not just claimed."
      />

      <SectionContainer className="pt-0">
        <Stepper steps={steps} currentStep={4} />
      </SectionContainer>

      <SectionContainer>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardBody className="space-y-4">
              <h2 className="font-display text-xl">What the commit hash means</h2>
              <p className="text-sm leading-relaxed text-content-secondary">
                The commit hash is a fingerprint of today&apos;s secret number, salt,
                draw ID, date, and valid range — computed before anyone submits a
                guess. Changing the secret after commit would produce a different
                hash, which is publicly detectable.
              </p>
            </CardBody>
          </Card>
          <Card inset>
            <CardBody className="space-y-4">
              <h2 className="font-display text-xl">Verification formula</h2>
              <code className="block rounded-md border border-border-subtle bg-surface-elevated-2 p-4 font-mono text-xs leading-relaxed text-content-secondary">
                SHA256(&quot;v1|draw_id|date_utc|min_number|max_number|secret_number|salt&quot;)
              </code>
              <p className="text-sm text-content-secondary">
                Salt is random hex. Secret number sits within the published min–max
                range. Recomputed hash must equal the published commit hash.
              </p>
            </CardBody>
          </Card>
        </div>
      </SectionContainer>

      <SectionContainer>
        <Card>
          <CardBody className="space-y-4">
            <h2 className="font-display text-xl">Example</h2>
            <HashDisplay
              hash="a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456"
              label="Example commit hash (illustrative)"
            />
            <p className="text-sm text-content-secondary">
              After reveal, you receive secret number + salt. Plug them into the
              formula above — the result must match the hash published before play.
            </p>
          </CardBody>
        </Card>
      </SectionContainer>

      <SectionContainer>
        <FairnessDemo />
      </SectionContainer>
    </PageShell>
  );
}
